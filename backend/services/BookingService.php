<?php
/**
 * TWENDA KUMOSI - Servico de Reservas
 * services/BookingService.php
 */

class BookingService
{
    private BookingRepository $bookings;
    private TripRepository    $trips;
    private UserRepository    $users;

    public function __construct(
        BookingRepository $bookings,
        TripRepository    $trips,
        UserRepository    $users
    ) {
        $this->bookings = $bookings;
        $this->trips    = $trips;
        $this->users    = $users;
    }

    public function list(array $filters, int $limit, int $offset): array
    {
        $this->bookings->expirePendingPastConfirmationDeadline(
            !empty($filters['trip_id']) ? (int)$filters['trip_id'] : null,
            !empty($filters['driver_id']) ? (int)$filters['driver_id'] : null
        );

        return $this->bookings->paginate($filters, $limit, $offset);
    }

    public function getByUuid(string $uuid): ?array
    {
        return $this->bookings->findByUuid($uuid);
    }

    public function create(array $authUser, array $data): array
    {
        Logger::info('booking.create.payload', ['user_id' => $authUser['id'], 'payload' => $this->safeLogPayload($data)]);

        if (($authUser['role'] ?? '') !== 'passenger') {
            Response::forbidden('Apenas passageiros podem reservar viagens.');
        }

        $tripKey = (string)($data['trip_uuid'] ?? $data['trip_id'] ?? '');
        $trip = ctype_digit($tripKey) ? $this->trips->findById((int)$tripKey) : $this->trips->findByUuid($tripKey);
        if (!$trip) Response::notFound(__('trips.not_found'));

        if ((int)$trip['driver_id'] === (int)$authUser['id']) {
            Response::badRequest(__('bookings.cannot_book_own'));
        }
        if ($trip['status'] !== 'scheduled') {
            Response::badRequest('Esta viagem nao esta disponivel para reservas.');
        }
        if ($this->isPastDeparture($trip)) {
            Response::badRequest('Esta viagem ja passou e nao aceita novas reservas.');
        }
        if ($this->bookings->existsForPassenger((int)$trip['id'], (int)$authUser['id'])) {
            Response::badRequest(__('trips.already_booked'));
        }

        $seats = (int)($data['seats'] ?? $data['seats_booked'] ?? 1);
        if ($seats < 1 || $seats > 4) {
            Response::badRequest('Pode reservar entre 1 e 4 lugares por carona.');
        }

        $totalPrice = round((float)$trip['price_per_seat'] * $seats, 2);
        $db = Database::getInstance();

        try {
            $db->beginTransaction();
            $freshTrip = $this->trips->findById((int)$trip['id']);
            if (!$freshTrip || (int)$freshTrip['available_seats'] < $seats) {
                $db->rollBack();
                Response::badRequest(__('trips.no_seats'));
            }
            if ($freshTrip['status'] !== 'scheduled' || $this->isPastDeparture($freshTrip)) {
                $db->rollBack();
                Response::badRequest('Esta viagem ja passou e nao aceita novas reservas.');
            }

            $status = (($freshTrip['booking_mode'] ?? 'manual') === 'automatic') ? 'accepted' : 'pending';
            $bookingId = $this->bookings->create([
                'uuid'         => UuidHelper::generate(),
                'trip_id'      => (int)$freshTrip['id'],
                'passenger_id' => (int)$authUser['id'],
                'seats_booked' => $seats,
                'total_price'  => $totalPrice,
                'status'       => $status,
                'message'      => Sanitizer::string($data['message'] ?? $data['notes'] ?? ''),
            ]);

            $this->trips->adjustSeats((int)$freshTrip['id'], -$seats);
            $db->commit();
        } catch (Throwable $e) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            Logger::error('booking.create.failed', [
                'user_id' => $authUser['id'],
                'trip_id' => $trip['id'] ?? null,
                'error' => $e->getMessage(),
            ]);
            throw $e;
        }

        $booking   = $this->bookings->findById($bookingId);
        $driver    = $this->users->findById((int)$trip['driver_id']);
        $passenger = $this->users->findById((int)$authUser['id']);
        if ($booking['status'] === 'accepted') {
            $this->ensureConversation($booking);
        }

        NotificationService::create(
            (int)$trip['driver_id'],
            'booking_received',
            __('notifications.booking_received'),
            "O passageiro {$passenger['name']} reservou $seats vaga(s) na sua viagem.",
            [
                'booking_id' => (int)$booking['id'],
                'booking_uuid' => $booking['uuid'],
                'trip_id' => (int)$trip['id'],
                'trip_uuid' => $trip['uuid'] ?? null,
                'passenger_id' => (int)$authUser['id'],
                'route' => '/driver/trips/' . ($trip['uuid'] ?? $trip['id']) . '/passengers',
            ]
        );

        $mailService = new MailService();
        $mailService->sendBookingNotification($driver, $passenger, $trip, $booking);

        return $booking;
    }

    public function accept(int $bookingId): array
    {
        $this->bookings->expirePendingPastConfirmationDeadline();
        $booking = $this->bookings->findById($bookingId);
        if ($booking && $booking['status'] === 'expired') {
            Response::badRequest('Data excedida: esta reserva nao foi confirmada dentro de 24 horas apos a publicacao da viagem.');
        }
        if (!$booking || $booking['status'] !== 'pending') {
            Response::badRequest(__('bookings.already_decided'));
        }

        $this->bookings->updateStatus($bookingId, 'accepted');

        $passenger = $this->users->findById((int)$booking['passenger_id']);
        $trip      = $this->trips->findById((int)$booking['trip_id']);
        $this->ensureConversation($booking);

        NotificationService::create(
            (int)$booking['passenger_id'],
            'booking_accepted',
            __('notifications.booking_accepted'),
            "A sua reserva para {$trip['origin_city']} -> {$trip['dest_city']} foi aceite!",
            [
                'booking_id' => (int)$booking['id'],
                'booking_uuid' => $booking['uuid'],
                'trip_id' => (int)$trip['id'],
                'trip_uuid' => $trip['uuid'] ?? null,
                'route' => '/passenger/bookings',
            ]
        );

        $mailService = new MailService();
        $mailService->sendBookingAccepted($passenger, $trip);

        return $this->bookings->findById($bookingId);
    }

    public function reject(int $bookingId): array
    {
        $booking = $this->bookings->findById($bookingId);
        if (!$booking || $booking['status'] !== 'pending') {
            Response::badRequest(__('bookings.already_decided'));
        }

        $this->bookings->updateStatus($bookingId, 'rejected');
        $this->trips->adjustSeats((int)$booking['trip_id'], (int)$booking['seats_booked']);

        NotificationService::create(
            (int)$booking['passenger_id'],
            'booking_rejected',
            __('notifications.booking_rejected'),
            'A sua solicitacao de reserva foi rejeitada pelo motorista.',
            [
                'booking_id' => (int)$booking['id'],
                'booking_uuid' => $booking['uuid'],
                'trip_id' => (int)$booking['trip_id'],
                'route' => '/passenger/bookings',
            ]
        );

        return $this->bookings->findById($bookingId);
    }

    public function cancel(int $bookingId, string $cancelledBy, string $reason = ''): array
    {
        $booking = $this->bookings->findById($bookingId);
        if (!$booking || in_array($booking['status'], ['cancelled', 'rejected', 'completed'], true)) {
            Response::badRequest(__('bookings.already_decided'));
        }

        $this->bookings->updateStatus($bookingId, 'cancelled', [
            'cancelled_by'  => $cancelledBy,
            'cancel_reason' => $reason,
        ]);

        if (in_array($booking['status'], ['pending', 'accepted'], true)) {
            $this->trips->adjustSeats((int)$booking['trip_id'], (int)$booking['seats_booked']);
        }

        $notifyUserId = $cancelledBy === 'passenger'
            ? (int)$booking['driver_id']
            : (int)$booking['passenger_id'];

        NotificationService::create(
            $notifyUserId,
            'booking_cancelled',
            __('notifications.booking_cancelled'),
            'Uma reserva foi cancelada.',
            [
                'booking_id' => (int)$booking['id'],
                'booking_uuid' => $booking['uuid'],
                'trip_id' => (int)$booking['trip_id'],
                'route' => $cancelledBy === 'passenger'
                    ? '/driver/trips/' . (int)$booking['trip_id'] . '/passengers'
                    : '/passenger/bookings',
            ]
        );

        return $this->bookings->findById($bookingId);
    }

    private function safeLogPayload(array $data): array
    {
        unset($data['password'], $data['token'], $data['authorization']);
        return $data;
    }

    private function isPastDeparture(array $trip): bool
    {
        $departure = strtotime(($trip['departure_date'] ?? '') . ' ' . ($trip['departure_time'] ?? '00:00:00'));
        return $departure !== false && $departure < time();
    }

    private function ensureConversation(array $booking): void
    {
        $db = Database::getInstance();
        $stmt = $db->prepare('SELECT COUNT(*) FROM conversations WHERE booking_id = ?');
        $stmt->execute([(int)$booking['id']]);
        if ((int)$stmt->fetchColumn() > 0) {
            return;
        }

        $stmt = $db->prepare('
            SELECT id
            FROM conversations
            WHERE driver_id = ? AND passenger_id = ?
            ORDER BY id DESC
            LIMIT 1
        ');
        $stmt->execute([(int)$booking['driver_id'], (int)$booking['passenger_id']]);
        $conversationId = (int)($stmt->fetchColumn() ?: 0);
        if ($conversationId > 0) {
            $stmt = $db->prepare('
                UPDATE conversations
                SET trip_id = ?, booking_id = ?
                WHERE id = ?
            ');
            $stmt->execute([
                (int)$booking['trip_id'],
                (int)$booking['id'],
                $conversationId,
            ]);
            return;
        }

        $stmt = $db->prepare('
            INSERT INTO conversations (uuid, trip_id, booking_id, driver_id, passenger_id)
            VALUES (?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            UuidHelper::generate(),
            (int)$booking['trip_id'],
            (int)$booking['id'],
            (int)$booking['driver_id'],
            (int)$booking['passenger_id'],
        ]);
    }
}
