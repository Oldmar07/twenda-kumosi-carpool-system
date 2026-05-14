<?php
/**
 * TWENDA KUMOSI - Controller de Viagens
 * controllers/TripController.php
 */

require_once __DIR__ . '/../repositories/TripRepository.php';
require_once __DIR__ . '/../services/TripService.php';

class TripController
{
    private TripService $tripService;

    public function __construct()
    {
        $this->tripService = new TripService(new TripRepository());
    }

    // ── GET /trips ────────────────────────────────────────────
    public function index(): void
    {
        $filters = [
            'origin_city'    => Sanitizer::string($_GET['origin']       ?? ''),
            'dest_city'      => Sanitizer::string($_GET['destination']   ?? ''),
            'departure_date' => Sanitizer::string($_GET['date']          ?? ''),
            'min_price'      => $_GET['min_price'] ?? null,
            'max_price'      => $_GET['max_price'] ?? null,
            'seats'          => $_GET['seats']     ?? null,
        ];

        $page   = Paginator::parse();
        $result = $this->tripService->search($filters, $page['per_page'], $page['offset']);

        Response::paginated($result['data'], Paginator::meta($result['total'], $page['page'], $page['per_page']));
    }

    // ── GET /trips/my ─────────────────────────────────────────
    public function myTrips(): void
    {
        $user   = AuthMiddleware::user();
        $status = Sanitizer::string($_GET['status'] ?? '');
        $page   = Paginator::parse();
        $result = $this->tripService->myTrips($user['id'], $user['role'], $status, $page['per_page'], $page['offset']);

        Response::paginated($result['data'], Paginator::meta($result['total'], $page['page'], $page['per_page']));
    }

    // ── GET /trips/{uuid} ─────────────────────────────────────
    public function show(string $uuid): void
    {
        $trip = $this->tripService->getByUuid($uuid);
        if (!$trip) Response::notFound(__('trips.not_found'));
        Response::ok($trip);
    }

    // ── POST /trips ───────────────────────────────────────────
    public function store(): void
    {
        $user = AuthMiddleware::user();
        if ($user['role'] !== 'driver') {
            Response::forbidden(__('trips.not_driver'));
        }

        $data = $this->normalizeRouteFields(Sanitizer::requestBody());
        $validator = Validator::make($data, [
            'origin_address'    => 'required|max:255',
            'origin_city'       => 'required|max:100',
            'dest_address'      => 'required|max:255',
            'dest_city'         => 'required|max:100',
            'departure_date'    => 'required|date',
            'departure_time'    => 'required|time',
            'price_per_seat'    => 'required|numeric|min_val:0|max_val:500000',
            'total_seats'       => 'required|integer|min_val:1|max_val:8',
            'conversation_preference' => 'in:quiet,chatty,flexible',
            'booking_mode'      => 'in:manual,automatic',
        ]);
        if ($validator->fails()) Response::unprocessable($validator->errors());

        $trip = $this->tripService->create($user['id'], $data);
        Response::created($trip, __('trips.created'));
    }

    // ── PUT /trips/{uuid} ─────────────────────────────────────
    public function update(string $uuid): void
    {
        $user = AuthMiddleware::user();
        $data = $this->normalizeRouteFields(Sanitizer::requestBody());

        $trip = $this->tripService->getByUuid($uuid);
        if (!$trip) Response::notFound(__('trips.not_found'));

        if ((int)$trip['driver_id'] !== (int)$user['id'] && $user['role'] !== 'admin') {
            Response::forbidden(__('trips.not_yours'));
        }

        $validator = Validator::make($data, [
            'departure_date' => 'date',
            'departure_time' => 'time',
            'price_per_seat' => 'numeric|min_val:0|max_val:500000',
            'total_seats'    => 'integer|min_val:1|max_val:8',
            'conversation_preference' => 'in:quiet,chatty,flexible',
            'booking_mode'   => 'in:manual,automatic',
        ]);
        if ($validator->fails()) Response::unprocessable($validator->errors());

        $updated = $this->tripService->update((int)$trip['id'], $data);
        Response::ok($updated, __('trips.updated'));
    }

    // ── DELETE /trips/{uuid} ──────────────────────────────────
    public function destroy(string $uuid): void
    {
        $user = AuthMiddleware::user();
        $trip = $this->tripService->getByUuid($uuid);
        if (!$trip) Response::notFound(__('trips.not_found'));

        if ((int)$trip['driver_id'] !== (int)$user['id'] && $user['role'] !== 'admin') {
            Response::forbidden(__('trips.not_yours'));
        }

        $this->tripService->delete((int)$trip['id']);
        Response::ok(null, __('trips.deleted'));
    }

    // ── POST /trips/{uuid}/cancel ─────────────────────────────
    public function cancel(string $uuid): void
    {
        $user   = AuthMiddleware::user();
        $data   = Sanitizer::requestBody();
        $reason = Sanitizer::string($data['reason'] ?? '');

        $trip = $this->tripService->getByUuid($uuid);
        if (!$trip) Response::notFound(__('trips.not_found'));

        if ((int)$trip['driver_id'] !== (int)$user['id'] && $user['role'] !== 'admin') {
            Response::forbidden(__('trips.not_yours'));
        }

        $updated = $this->tripService->cancel((int)$trip['id'], $reason);
        Response::ok($updated, __('trips.cancelled'));
    }

    // ── POST /trips/{uuid}/complete ───────────────────────────
    public function complete(string $uuid): void
    {
        $user = AuthMiddleware::user();

        $trip = $this->tripService->getByUuid($uuid);
        if (!$trip) Response::notFound(__('trips.not_found'));

        if ((int)$trip['driver_id'] !== (int)$user['id'] && $user['role'] !== 'admin') {
            Response::forbidden(__('trips.not_yours'));
        }

        $updated = $this->tripService->complete((int)$trip['id']);
        Response::ok($updated, 'Viagem concluída.');
    }

    private function normalizeRouteFields(array $data): array
    {
        if (empty($data['origin_address']) && !empty($data['origin'])) {
            $data['origin_address'] = $data['origin'];
        }
        if (empty($data['dest_address']) && !empty($data['destination'])) {
            $data['dest_address'] = $data['destination'];
        }
        if (empty($data['dest_lat']) && isset($data['destination_lat'])) {
            $data['dest_lat'] = $data['destination_lat'];
        }
        if (empty($data['dest_lng']) && isset($data['destination_lng'])) {
            $data['dest_lng'] = $data['destination_lng'];
        }
        if (empty($data['price_per_seat']) && isset($data['price'])) {
            $data['price_per_seat'] = $data['price'];
        }
        if (empty($data['total_seats'])) {
            $data['total_seats'] = $data['seats_total'] ?? $data['seats_available'] ?? null;
        }
        if (empty($data['description']) && isset($data['notes'])) {
            $data['description'] = $data['notes'];
        }
        if (!empty($data['departure_time']) && str_contains((string)$data['departure_time'], 'T')) {
            $dateTime = (string)$data['departure_time'];
            $data['departure_date'] = $data['departure_date'] ?? substr($dateTime, 0, 10);
            $data['departure_time'] = substr($dateTime, 11, 5);
        }

        foreach ([['origin_address', 'origin_city'], ['dest_address', 'dest_city']] as [$addressField, $cityField]) {
            if (!empty($data[$addressField])) {
                $data[$addressField] = mb_substr(trim((string)$data[$addressField]), 0, 255);
            }

            $citySource = trim((string)($data[$cityField] ?? $data[$addressField] ?? ''));
            if ($citySource !== '') {
                $parts = array_values(array_filter(array_map('trim', explode(',', $citySource))));
                $city = $parts[0] ?? $citySource;
                $data[$cityField] = mb_substr($city, 0, 100);
            }
        }

        return $data;
    }
}
