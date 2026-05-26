<?php
/**
 * TWENDA KUMOSI - Roteador Principal
 * routes/router.php
 */

// ── Parseia a URI ─────────────────────────────────────────────
$requestUri    = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$requestMethod = $_SERVER['REQUEST_METHOD'];

// Remove barra final (exceto raiz)
$requestUri = rtrim($requestUri, '/') ?: '/';

// Remove prefixo /api/v1 se existir
$base = '/api/v1';
if (str_starts_with($requestUri, $base)) {
    $requestUri = substr($requestUri, strlen($base)) ?: '/';
} elseif (str_starts_with($requestUri, '/api')) {
    $requestUri = substr($requestUri, strlen('/api')) ?: '/';
}

// ── Segmentos da rota ─────────────────────────────────────────
$segments = explode('/', ltrim($requestUri, '/'));
$resource = $segments[0] ?? '';
$param1   = $segments[1] ?? null;
$param2   = $segments[2] ?? null;
$param3   = $segments[3] ?? null;

// ── Middlewares globais ───────────────────────────────────────
require_once __DIR__ . '/../middlewares/RateLimitMiddleware.php';
require_once __DIR__ . '/../middlewares/AuthMiddleware.php';
require_once __DIR__ . '/../middlewares/RoleMiddleware.php';
require_once __DIR__ . '/../middlewares/LanguageMiddleware.php';

// Determina idioma da requisição
LanguageMiddleware::handle();

// ── Carrega Controllers ───────────────────────────────────────
require_once __DIR__ . '/../controllers/AuthController.php';
require_once __DIR__ . '/../controllers/UserController.php';
require_once __DIR__ . '/../controllers/TripController.php';
require_once __DIR__ . '/../controllers/BookingController.php';
require_once __DIR__ . '/../controllers/RatingController.php';
require_once __DIR__ . '/../controllers/NotificationController.php';
require_once __DIR__ . '/../controllers/AdminController.php';
require_once __DIR__ . '/../controllers/PassengerDashboardController.php';
require_once __DIR__ . '/../controllers/GeoController.php';
require_once __DIR__ . '/../controllers/ReportController.php';
require_once __DIR__ . '/../controllers/ChatController.php';
require_once __DIR__ . '/../controllers/HomeController.php';
require_once __DIR__ . '/../controllers/DriverController.php';

// ── Tabela de rotas ───────────────────────────────────────────
switch ($resource) {

    // ── Health check ──────────────────────────────────────────
    case '':
    case 'health':
        Response::json(['status' => 'ok', 'app' => 'Twenda Kumosi', 'version' => '1.0.0']);
        break;

    case 'home':
        (new HomeController())->index();
        break;

    // ── AUTH ──────────────────────────────────────────────────
    case 'auth':
        $ctrl = new AuthController();
        match (true) {
            $requestMethod === 'POST' && $param1 === 'register'           => $ctrl->register(),
            $requestMethod === 'POST' && $param1 === 'login'              => $ctrl->login(),
            $requestMethod === 'POST' && $param1 === 'logout'             => $ctrl->logout(),
            $requestMethod === 'POST' && $param1 === 'refresh'            => $ctrl->refresh(),
            $requestMethod === 'POST' && $param1 === 'forgot-password'    => $ctrl->forgotPassword(),
            $requestMethod === 'POST' && $param1 === 'reset-password'     => $ctrl->resetPassword(),
            $requestMethod === 'GET'  && $param1 === 'verify-email'       => $ctrl->verifyEmail(),
            $requestMethod === 'POST' && $param1 === 'resend-verification'=> $ctrl->resendVerification(),
            default => Response::json(['error' => __('errors.route_not_found')], 404),
        };
        break;

    // ── USERS ─────────────────────────────────────────────────
    case 'users':
        AuthMiddleware::handle();
        $ctrl = new UserController();
        match (true) {
            $requestMethod === 'GET'    && $param1 === null              => $ctrl->index(),
            $requestMethod === 'GET'    && $param1 === 'me'             => $ctrl->me(),
            $requestMethod === 'PUT'    && $param1 === 'me'             => $ctrl->updateMe(),
            $requestMethod === 'POST'   && $param1 === 'me' && $param2 === 'avatar' => $ctrl->uploadAvatar(),
            $requestMethod === 'PUT'    && $param1 === 'me' && $param2 === 'password' => $ctrl->changePassword(),
            $requestMethod === 'GET'    && $param1 !== null              => $ctrl->show($param1),
            $requestMethod === 'DELETE' && $param1 === 'me'             => $ctrl->deleteAccount(),
            default => Response::json(['error' => __('errors.route_not_found')], 404),
        };
        break;

    // ── TRIPS ─────────────────────────────────────────────────
    case 'trips':
        $ctrl = new TripController();
        match (true) {
            $requestMethod === 'GET'    && $param1 === null              => $ctrl->index(),
            $requestMethod === 'POST'   && $param1 === null
                && AuthMiddleware::handle() !== false                    => $ctrl->store(),
            $requestMethod === 'GET'    && $param1 === 'my' && $param2 === null
                && AuthMiddleware::handle() !== false                    => $ctrl->myTrips(),
            $requestMethod === 'GET'    && $param1 !== null && $param2 === null => $ctrl->show($param1),
            $requestMethod === 'PUT'    && $param1 !== null
                && AuthMiddleware::handle() !== false                    => $ctrl->update($param1),
            $requestMethod === 'DELETE' && $param1 !== null
                && AuthMiddleware::handle() !== false                    => $ctrl->destroy($param1),
            $requestMethod === 'POST'   && $param1 !== null && $param2 === 'cancel'
                && AuthMiddleware::handle() !== false                    => $ctrl->cancel($param1),
            $requestMethod === 'POST'   && $param1 !== null && $param2 === 'complete'
                && AuthMiddleware::handle() !== false                    => $ctrl->complete($param1),
            default => Response::json(['error' => __('errors.route_not_found')], 404),
        };
        break;

    // ── BOOKINGS ──────────────────────────────────────────────
    case 'bookings':
        AuthMiddleware::handle();
        $ctrl = new BookingController();
        match (true) {
            $requestMethod === 'GET'    && $param1 === null          => $ctrl->index(),
            $requestMethod === 'POST'   && $param1 === null          => $ctrl->store(),
            $requestMethod === 'GET'    && $param1 !== null && $param2 === null => $ctrl->show($param1),
            $requestMethod === 'POST'   && $param1 !== null && $param2 === 'accept'  => $ctrl->accept($param1),
            $requestMethod === 'POST'   && $param1 !== null && $param2 === 'reject'  => $ctrl->reject($param1),
            $requestMethod === 'POST'   && $param1 !== null && $param2 === 'cancel'  => $ctrl->cancel($param1),
            default => Response::json(['error' => __('errors.route_not_found')], 404),
        };
        break;

    // Passenger dashboard
    case 'passenger':
        AuthMiddleware::handle();
        $ctrl = new PassengerDashboardController();
        match (true) {
            $requestMethod === 'GET' && $param1 === 'dashboard' && $param2 === 'stats'    => $ctrl->stats(),
            $requestMethod === 'GET' && $param1 === 'dashboard' && $param2 === 'charts'   => $ctrl->charts(),
            $requestMethod === 'GET' && $param1 === 'dashboard' && $param2 === 'trips'    => $ctrl->trips(),
            $requestMethod === 'GET' && $param1 === 'dashboard' && $param2 === 'bookings' => $ctrl->bookings(),
            default => Response::json(['error' => __('errors.route_not_found')], 404),
        };
        break;

    case 'driver':
        AuthMiddleware::handle();
        $ctrl = new DriverController();
        match (true) {
            $requestMethod === 'GET' && $param1 === 'earnings' => $ctrl->earnings(),
            default => Response::json(['error' => __('errors.route_not_found')], 404),
        };
        break;

    // ── RATINGS ───────────────────────────────────────────────
    case 'ratings':
        AuthMiddleware::handle();
        $ctrl = new RatingController();
        match (true) {
            $requestMethod === 'POST' && $param1 === null        => $ctrl->store(),
            $requestMethod === 'GET'  && $param1 !== null        => $ctrl->userRatings($param1),
            default => Response::json(['error' => __('errors.route_not_found')], 404),
        };
        break;

    // ── NOTIFICATIONS ─────────────────────────────────────────
    case 'notifications':
        AuthMiddleware::handle();
        $ctrl = new NotificationController();
        match (true) {
            $requestMethod === 'GET'    && $param1 === null         => $ctrl->index(),
            $requestMethod === 'PUT'    && $param1 === 'read-all'   => $ctrl->markAllRead(),
            $requestMethod === 'PUT'    && $param1 !== null         => $ctrl->markRead($param1),
            $requestMethod === 'DELETE' && $param1 !== null         => $ctrl->destroy($param1),
            default => Response::json(['error' => __('errors.route_not_found')], 404),
        };
        break;

    // ── CHAT ──────────────────────────────────────────────────
    case 'chat':
        AuthMiddleware::handle();
        $ctrl = new ChatController();
        match (true) {
            $requestMethod === 'GET'  && $param1 === null                           => $ctrl->index(),
            $requestMethod === 'GET'  && $param1 === 'booking' && $param2 !== null   => $ctrl->byBooking($param2),
            $requestMethod === 'GET'  && $param1 !== null && $param2 === null       => $ctrl->show($param1),
            $requestMethod === 'POST' && $param1 !== null && $param2 === 'messages' => $ctrl->send($param1),
            default => Response::json(['error' => __('errors.route_not_found')], 404),
        };
        break;

    // ── GEO / OpenStreetMap ───────────────────────────────────
    case 'geo':
        $ctrl = new GeoController();
        match (true) {
            $requestMethod === 'GET' && $param1 === 'search'   => $ctrl->search(),
            $requestMethod === 'GET' && $param1 === 'reverse'  => $ctrl->reverse(),
            $requestMethod === 'GET' && $param1 === 'route'    => $ctrl->route(),
            default => Response::json(['error' => __('errors.route_not_found')], 404),
        };
        break;

    // ── ADMIN ─────────────────────────────────────────────────
    case 'admin':
        AuthMiddleware::handle();
        RoleMiddleware::requireRole('admin');
        $ctrl = new AdminController();
        match (true) {
            $requestMethod === 'GET'   && $param1 === 'dashboard'                    => $ctrl->dashboard(),
            $requestMethod === 'GET'   && $param1 === 'users'                        => $ctrl->users(),
            $requestMethod === 'PUT'   && $param1 === 'users' && $param2 !== null && $param3 === 'block'   => $ctrl->blockUser($param2),
            $requestMethod === 'PUT'   && $param1 === 'users' && $param2 !== null && $param3 === 'unblock' => $ctrl->unblockUser($param2),
            $requestMethod === 'DELETE'&& $param1 === 'users' && $param2 !== null    => $ctrl->deleteUser($param2),
            $requestMethod === 'GET'   && $param1 === 'trips'                        => $ctrl->trips(),
            $requestMethod === 'DELETE'&& $param1 === 'trips' && $param2 !== null    => $ctrl->deleteTrip($param2),
            $requestMethod === 'GET'   && $param1 === 'logs'                         => $ctrl->logs(),
            default => Response::json(['error' => __('errors.route_not_found')], 404),
        };
        break;

    // ── REPORTS ───────────────────────────────────────────────
    case 'reports':
        AuthMiddleware::handle();
        RoleMiddleware::requireRole('admin');
        $ctrl = new ReportController();
        match (true) {
            $requestMethod === 'GET' && $param1 === 'csv' => $ctrl->exportCsv(),
            $requestMethod === 'GET' && $param1 === 'pdf' => $ctrl->exportPdf(),
            default => Response::json(['error' => __('errors.route_not_found')], 404),
        };
        break;

    // ── 404 ───────────────────────────────────────────────────
    default:
        Response::json(['error' => __('errors.route_not_found')], 404);
}
