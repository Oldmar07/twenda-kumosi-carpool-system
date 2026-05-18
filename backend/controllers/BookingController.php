<?php
/**
 * TWENDA KUMOSI - Controller de Reservas
 * controllers/BookingController.php
 */

require_once __DIR__ . '/../repositories/BookingRepository.php';
require_once __DIR__ . '/../repositories/TripRepository.php';
require_once __DIR__ . '/../repositories/UserRepository.php';
require_once __DIR__ . '/../services/BookingService.php';
require_once __DIR__ . '/../services/NotificationService.php';
require_once __DIR__ . '/../services/ActivityLogService.php';

class BookingController
{
    private BookingService $bookingService;

    public function __construct()
    {
        $this->bookingService = new BookingService(
            new BookingRepository(),
            new TripRepository(),
            new UserRepository()
        );
    }

    // ── GET /bookings ─────────────────────────────────────────
    public function index(): void
    {
        $user    = AuthMiddleware::user();
        $filters = [
            'status' => Sanitizer::string($_GET['status'] ?? ''),
            'trip_id' => isset($_GET['trip_id']) && $_GET['trip_id'] !== '' ? (int)$_GET['trip_id'] : 0,
        ];

        if ($user['role'] === 'passenger') {
            $filters['passenger_id'] = $user['id'];
        } elseif ($user['role'] === 'driver') {
            $filters['driver_id'] = $user['id'];
        }
        // Admin vê todas

        $page   = Paginator::parse();
        $result = $this->bookingService->list($filters, $page['per_page'], $page['offset']);
        Response::paginated($result['data'], Paginator::meta($result['total'], $page['page'], $page['per_page']));
    }

    // ── GET /bookings/{uuid} ──────────────────────────────────
    public function show(string $uuid): void
    {
        $user    = AuthMiddleware::user();
        $booking = $this->bookingService->getByUuid($uuid);
        if (!$booking) Response::notFound(__('bookings.not_found'));

        // Permissão: passageiro, motorista da viagem, ou admin
        if ($user['role'] !== 'admin'
            && (int)$booking['passenger_id'] !== (int)$user['id']
            && (int)$booking['driver_id']    !== (int)$user['id']) {
            Response::forbidden(__('bookings.not_yours'));
        }

        Response::ok($booking);
    }

    // ── POST /bookings ────────────────────────────────────────
    public function store(): void
    {
        $user = AuthMiddleware::user();

        if ($user['role'] !== 'passenger') {
            Response::forbidden('Apenas passageiros podem reservar viagens.');
        }

        $data = Sanitizer::requestBody();
        $validator = Validator::make($data, [
            'seats'       => 'integer|min_val:1|max_val:4',
            'seats_booked'=> 'integer|min_val:1|max_val:4',
        ]);
        if (empty($data['trip_uuid']) && empty($data['trip_id'])) {
            Response::unprocessable(['trip' => 'Informe a carona a reservar.']);
        }
        if ($validator->fails()) Response::unprocessable($validator->errors());

        $booking = $this->bookingService->create($user, $data);
        ActivityLogService::log('booking_created', 'Reserva criada', $user['id']);
        Response::created($booking, __('bookings.created'));
    }

    // ── POST /bookings/{uuid}/accept ──────────────────────────
    public function accept(string $uuid): void
    {
        $user    = AuthMiddleware::user();
        $booking = $this->bookingService->getByUuid($uuid);
        if (!$booking) Response::notFound(__('bookings.not_found'));

        // Apenas o motorista da viagem pode aceitar
        if ((int)$booking['driver_id'] !== (int)$user['id'] && $user['role'] !== 'admin') {
            Response::forbidden(__('bookings.not_yours'));
        }

        $updated = $this->bookingService->accept((int)$booking['id']);
        ActivityLogService::log('booking_accepted', 'Reserva aceite', $user['id']);
        Response::ok($updated, __('bookings.accepted'));
    }

    // ── POST /bookings/{uuid}/reject ──────────────────────────
    public function reject(string $uuid): void
    {
        $user    = AuthMiddleware::user();
        $booking = $this->bookingService->getByUuid($uuid);
        if (!$booking) Response::notFound(__('bookings.not_found'));

        if ((int)$booking['driver_id'] !== (int)$user['id'] && $user['role'] !== 'admin') {
            Response::forbidden(__('bookings.not_yours'));
        }

        $updated = $this->bookingService->reject((int)$booking['id']);
        Response::ok($updated, __('bookings.rejected'));
    }

    // ── POST /bookings/{uuid}/cancel ──────────────────────────
    public function cancel(string $uuid): void
    {
        $user    = AuthMiddleware::user();
        $data    = Sanitizer::requestBody();
        $booking = $this->bookingService->getByUuid($uuid);
        if (!$booking) Response::notFound(__('bookings.not_found'));

        $isPassenger = (int)$booking['passenger_id'] === (int)$user['id'];
        $isDriver    = (int)$booking['driver_id']    === (int)$user['id'];

        if (!$isPassenger && !$isDriver && $user['role'] !== 'admin') {
            Response::forbidden(__('bookings.not_yours'));
        }

        $by = $user['role'] === 'admin' ? 'admin' : ($isPassenger ? 'passenger' : 'driver');
        $updated = $this->bookingService->cancel((int)$booking['id'], $by, $data['reason'] ?? '');
        Response::ok($updated, __('bookings.cancelled'));
    }
}
