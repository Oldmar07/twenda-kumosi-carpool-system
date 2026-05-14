<?php
/**
 * TWENDA KUMOSI - Serviço de Viagens
 * services/TripService.php
 */

class TripService
{
    private TripRepository $trips;
    private UserRepository $users;

    public function __construct(TripRepository $trips)
    {
        $this->trips = $trips;
        $this->users = new UserRepository();
    }

    public function search(array $filters, int $limit, int $offset): array
    {
        return $this->trips->search($filters, $limit, $offset);
    }

    public function getByUuid(string $uuid): ?array
    {
        if (ctype_digit($uuid)) {
            return $this->trips->findById((int)$uuid);
        }
        return $this->trips->findByUuid($uuid);
    }

    public function myTrips(int $userId, string $role, string $status, int $limit, int $offset): array
    {
        // Para passageiro, busca histórico de viagens via bookings
        if ($role === 'passenger') {
            $db = Database::getInstance();
            $where = ['b.passenger_id = ?', 't.deleted_at IS NULL'];
            $params = [$userId];
            if ($status) { $where[] = 'b.status = ?'; $params[] = $status; }
            $whereStr = 'WHERE ' . implode(' AND ', $where);

            $total = (int)$db->prepare(
                "SELECT COUNT(*) FROM bookings b JOIN trips t ON t.id = b.trip_id $whereStr"
            )->execute($params) ? $db->query(
                "SELECT COUNT(*) FROM bookings b JOIN trips t ON t.id = b.trip_id $whereStr"
            )->fetchColumn() : 0;

            // Simplificado - retorna via booking repo
            $params[] = $limit; $params[] = $offset;
            $stmt = $db->prepare("
                SELECT t.*, b.status AS booking_status, b.seats_booked, b.total_price
                FROM bookings b
                JOIN trips t ON t.id = b.trip_id
                $whereStr ORDER BY t.departure_date DESC LIMIT ? OFFSET ?
            ");
            $stmt->execute($params);
            return ['total' => $total, 'data' => $stmt->fetchAll()];
        }

        return $this->trips->byDriver($userId, $status, $limit, $offset);
    }

    public function create(int $driverId, array $data): array
    {
        Logger::info('trip.create.payload', ['driver_id' => $driverId, 'payload' => $this->safeLogPayload($data)]);
        $driver = $this->users->findById($driverId);
        $this->assertDriverCanPublish($driver);
        $data = $this->normalizeTripPayload($data);
        $this->validateBusinessRules($driverId, $data);

        // Geocodifica se coordenadas não fornecidas
        $geoService = new GeoService();
        if (empty($data['origin_lat']) && !empty($data['origin_address'])) {
            $coords = $geoService->geocode($data['origin_address'] . ', ' . $data['origin_city']);
            if ($coords) { $data['origin_lat'] = $coords['lat']; $data['origin_lng'] = $coords['lng']; }
        }
        if (empty($data['dest_lat']) && !empty($data['dest_address'])) {
            $coords = $geoService->geocode($data['dest_address'] . ', ' . $data['dest_city']);
            if ($coords) { $data['dest_lat'] = $coords['lat']; $data['dest_lng'] = $coords['lng']; }
        }

        // Calcula distância se tiver coordenadas
        if (!empty($data['origin_lat']) && !empty($data['dest_lat'])) {
            $route = $geoService->getRoute(
                $data['origin_lat'], $data['origin_lng'],
                $data['dest_lat'],   $data['dest_lng']
            );
            if ($route) {
                $data['distance_km']      = $route['distance_km'];
                $data['duration_minutes'] = $route['duration_minutes'];
            }
        }

        $data['uuid']      = UuidHelper::generate();
        $data['driver_id'] = $driverId;

        try {
            $id = $this->trips->create($data);
            Logger::info('trip.create.success', ['driver_id' => $driverId, 'trip_id' => $id]);
            return $this->trips->findById($id);
        } catch (Throwable $e) {
            Logger::error('trip.create.failed', [
                'driver_id' => $driverId,
                'payload' => $this->safeLogPayload($data),
                'error' => $e->getMessage(),
            ]);
            throw $e;
        }
    }

    public function update(int $id, array $data): array
    {
        $allowed = [
            'origin_address', 'origin_city', 'dest_address', 'dest_city',
            'departure_date', 'departure_time', 'price_per_seat', 'total_seats',
            'description', 'luggage_allowed', 'pets_allowed', 'smoking_allowed',
            'pickup_points', 'dropoff_points', 'stops', 'conversation_preference',
            'air_conditioning', 'music_allowed', 'booking_mode',
        ];
        $fields = array_intersect_key($data, array_flip($allowed));
        if (isset($fields['departure_date'], $fields['departure_time'])) {
            $this->assertFutureDeparture($fields['departure_date'], $fields['departure_time']);
        }
        if (isset($fields['price_per_seat']) && ((float)$fields['price_per_seat'] < 0 || (float)$fields['price_per_seat'] > 500000)) {
            Response::badRequest('A contribuição de custo deve estar entre 0 e 500.000 Kz.');
        }
        if (isset($fields['total_seats'])) {
            $current = $this->trips->findById($id);
            $booked = (int)$current['total_seats'] - (int)$current['available_seats'];
            if ((int)$fields['total_seats'] < $booked) {
                Response::badRequest('Não pode reduzir os lugares abaixo das reservas já existentes.');
            }
            $fields['available_seats'] = (int)$fields['total_seats'] - $booked;
        }
        $this->trips->update($id, $fields);
        return $this->trips->findById($id);
    }

    public function delete(int $id): void
    {
        $this->trips->softDelete($id);
    }

    public function cancel(int $id, string $reason = ''): array
    {
        $trip = $this->trips->findById($id);
        if (!$trip || !in_array($trip['status'], ['scheduled', 'in_progress'], true)) {
            Response::badRequest(__('trips.cannot_cancel'));
        }

        $this->trips->update($id, [
            'status'           => 'cancelled',
            'cancelled_reason' => $reason,
            'cancelled_at'     => date('Y-m-d H:i:s'),
        ]);

        $this->users->update((int)$trip['driver_id'], [
            'cancellation_count' => ((int)($trip['driver_cancellation_count'] ?? 0)) + 1,
        ]);

        // Cancela todas as reservas pendentes/aceites
        $db = Database::getInstance();
        $db->prepare(
            "UPDATE bookings SET status='cancelled', cancelled_at=NOW(), cancelled_by='driver'
             WHERE trip_id = ? AND status IN ('pending','accepted')"
        )->execute([$id]);

        $this->recalculateCancellationRate((int)$trip['driver_id']);
        return $this->trips->findById($id);
    }

    public function complete(int $id): array
    {
        $trip = $this->trips->findById($id);
        if (!$trip || !in_array($trip['status'], ['scheduled', 'in_progress'], true)) {
            Response::badRequest('Esta viagem não pode ser concluída.');
        }

        $this->trips->update($id, ['status' => 'completed']);

        $db = Database::getInstance();
        $db->prepare(
            "UPDATE bookings SET status='completed'
             WHERE trip_id = ? AND status = 'accepted'"
        )->execute([$id]);

        return $this->trips->findById($id);
    }

    private function normalizeTripPayload(array $data): array
    {
        foreach (['pickup_points', 'dropoff_points', 'stops'] as $field) {
            if (isset($data[$field]) && is_array($data[$field])) {
                $data[$field] = json_encode($data[$field], JSON_UNESCAPED_UNICODE);
            }
        }
        $data['conversation_preference'] = $data['conversation_preference'] ?? 'flexible';
        $data['booking_mode'] = in_array(($data['booking_mode'] ?? 'manual'), ['manual', 'automatic'], true)
            ? $data['booking_mode']
            : 'manual';
        return $data;
    }

    private function validateBusinessRules(int $driverId, array $data): void
    {
        $this->assertFutureDeparture($data['departure_date'], $data['departure_time']);

        if ((int)$data['total_seats'] < 1 || (int)$data['total_seats'] > 8) {
            Response::badRequest('A viagem deve ter entre 1 e 8 lugares.');
        }
        if ((float)$data['price_per_seat'] < 0 || (float)$data['price_per_seat'] > 500000) {
            Response::badRequest('A contribuição de custo deve estar entre 0 e 500.000 Kz.');
        }
        if (mb_strtolower(trim($data['origin_city'])) === mb_strtolower(trim($data['dest_city']))) {
            Response::badRequest('Origem e destino devem ser diferentes.');
        }
        if ($this->trips->duplicateExists($driverId, $data)) {
            Response::badRequest('Já existe uma carona publicada para esta rota e horário.');
        }
    }

    private function assertFutureDeparture(string $date, string $time): void
    {
        $departure = DateTime::createFromFormat('Y-m-d H:i', $date . ' ' . substr($time, 0, 5));
        if (!$departure || $departure <= new DateTime()) {
            Response::badRequest(__('trips.past_date'));
        }
    }

    private function assertDriverCanPublish(?array $driver): void
    {
        if (!$driver || $driver['role'] !== 'driver') {
            Response::forbidden(__('trips.not_driver'));
        }
        if (!empty($driver['is_blocked']) || empty($driver['is_active'])) {
            Response::forbidden('Conta sem permissão para publicar caronas.');
        }
        foreach (['car_model', 'car_plate'] as $field) {
            if (empty($driver[$field])) {
                Response::badRequest('Complete o perfil de motorista e os dados da viatura antes de publicar.');
            }
        }
        if (empty($driver['terms_accepted_at'])) {
            Response::badRequest('Aceite os termos da plataforma antes de publicar uma carona.');
        }
    }

    private function recalculateCancellationRate(int $driverId): void
    {
        $db = Database::getInstance();
        $stmt = $db->prepare("SELECT COUNT(*) total, SUM(status = 'cancelled') cancelled FROM trips WHERE driver_id = ? AND deleted_at IS NULL");
        $stmt->execute([$driverId]);
        $row = $stmt->fetch();
        $total = max(1, (int)$row['total']);
        $rate = round(((int)$row['cancelled'] / $total) * 100, 2);
        $updates = ['cancellation_rate' => $rate, 'cancellation_count' => (int)$row['cancelled']];
        if ($rate > 40 && $total >= 3) {
            $updates['is_blocked'] = 1;
            $updates['blocked_reason'] = 'Taxa de cancelamento acima do limite operacional.';
            $updates['blocked_at'] = date('Y-m-d H:i:s');
        }
        $this->users->update($driverId, $updates);
    }

    private function safeLogPayload(array $data): array
    {
        unset($data['password'], $data['token'], $data['authorization']);
        return $data;
    }
}
