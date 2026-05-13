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

        $data = Sanitizer::requestBody();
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
        $data = Sanitizer::requestBody();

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

        $this->tripService->cancel((int)$trip['id'], $reason);
        Response::ok(null, __('trips.cancelled'));
    }
}
