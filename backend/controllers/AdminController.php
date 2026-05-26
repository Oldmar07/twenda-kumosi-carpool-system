<?php
/**
 * TWENDA KUMOSI - Controller Administrativo
 * controllers/AdminController.php
 */

require_once __DIR__ . '/../repositories/UserRepository.php';
require_once __DIR__ . '/../repositories/TripRepository.php';
require_once __DIR__ . '/../services/ActivityLogService.php';

class AdminController
{
    private PDO            $db;
    private UserRepository $users;
    private TripRepository $trips;

    public function __construct()
    {
        $this->db    = Database::getInstance();
        $this->users = new UserRepository();
        $this->trips = new TripRepository();
    }

    // ── GET /admin/dashboard ──────────────────────────────────
    public function dashboard(): void
    {
        $today = date('Y-m-d');
        $month = date('Y-m');

        // Totais de utilizadores
        $usersTotal      = $this->scalar('SELECT COUNT(*) FROM users WHERE deleted_at IS NULL');
        $driversTotal    = $this->scalar("SELECT COUNT(*) FROM users WHERE role='driver' AND deleted_at IS NULL");
        $passengersTotal = $this->scalar("SELECT COUNT(*) FROM users WHERE role='passenger' AND deleted_at IS NULL");
        $blockedTotal    = $this->scalar('SELECT COUNT(*) FROM users WHERE is_blocked=1 AND deleted_at IS NULL');
        $onlineTotal     = $this->scalar("
            SELECT COUNT(*)
            FROM users
            WHERE deleted_at IS NULL
              AND is_active = 1
              AND is_blocked = 0
              AND last_seen_at >= DATE_SUB(NOW(), INTERVAL 5 MINUTE)
        ");

        // Totais de viagens
        $tripsTotal      = $this->scalar('SELECT COUNT(*) FROM trips WHERE deleted_at IS NULL');
        $tripsToday      = $this->scalar("SELECT COUNT(*) FROM trips WHERE departure_date='$today' AND deleted_at IS NULL");
        $tripsMonth      = $this->scalar("SELECT COUNT(*) FROM trips WHERE DATE_FORMAT(departure_date,'%Y-%m')='$month' AND deleted_at IS NULL");
        $tripsCompleted  = $this->scalar("SELECT COUNT(*) FROM trips WHERE status='completed' AND deleted_at IS NULL");
        $tripsCancelled  = $this->scalar("SELECT COUNT(*) FROM trips WHERE status='cancelled' AND deleted_at IS NULL");
        $tripsScheduled  = $this->scalar("SELECT COUNT(*) FROM trips WHERE status='scheduled' AND deleted_at IS NULL");
        $tripsActive     = $this->scalar("SELECT COUNT(*) FROM trips WHERE status IN ('scheduled','active') AND deleted_at IS NULL");
        $tripsInProgress = $this->scalar("SELECT COUNT(*) FROM trips WHERE status IN ('in_progress','ongoing') AND deleted_at IS NULL");

        // Finanças
        $earningsToday   = $this->scalar("SELECT COALESCE(SUM(p.amount),0) FROM payments p WHERE DATE(p.paid_at)='$today' AND p.status='completed'");
        $earningsMonth   = $this->scalar("SELECT COALESCE(SUM(p.amount),0) FROM payments p WHERE DATE_FORMAT(p.paid_at,'%Y-%m')='$month' AND p.status='completed'");
        $earningsTotal   = $this->scalar("SELECT COALESCE(SUM(amount),0) FROM payments WHERE status='completed'");
        $estimatedRevenue = $this->scalar("
            SELECT COALESCE(SUM(b.total_price),0)
            FROM bookings b
            JOIN trips t ON t.id = b.trip_id
            WHERE b.status IN ('accepted','completed')
              AND t.deleted_at IS NULL
        ");

        // Avaliações
        $avgRating       = $this->scalar('SELECT COALESCE(AVG(score),0) FROM ratings');
        $totalRatings    = $this->scalar('SELECT COUNT(*) FROM ratings');

        // Reservas
        $bookingsTotal   = $this->scalar('SELECT COUNT(*) FROM bookings');
        $bookingsPending = $this->scalar("SELECT COUNT(*) FROM bookings WHERE status='pending'");

        // Utilizadores mais ativos (por viagens publicadas ou reservas)
        $topDrivers = $this->fetchAll("
            SELECT u.uuid, u.name, u.avatar, u.average_rating, u.total_trips,
                   COUNT(t.id) AS trip_count
            FROM users u
            LEFT JOIN trips t ON t.driver_id = u.id AND t.deleted_at IS NULL
            WHERE u.role = 'driver' AND u.deleted_at IS NULL
            GROUP BY u.id ORDER BY trip_count DESC LIMIT 5
        ");

        $topPassengers = $this->fetchAll("
            SELECT u.uuid, u.name, u.avatar, COUNT(b.id) AS booking_count
            FROM users u
            LEFT JOIN bookings b ON b.passenger_id = u.id
            WHERE u.role = 'passenger' AND u.deleted_at IS NULL
            GROUP BY u.id ORDER BY booking_count DESC LIMIT 5
        ");

        // Rotas mais utilizadas
        $topRoutes = $this->fetchAll("
            SELECT t.origin_city, t.dest_city,
                   COUNT(t.id) AS trip_count,
                   COUNT(b.id) AS booking_count,
                   COALESCE(AVG(t.price_per_seat),0) AS avg_price
            FROM trips t
            LEFT JOIN bookings b ON b.trip_id = t.id AND b.status IN ('accepted','completed')
            WHERE t.deleted_at IS NULL
            GROUP BY t.origin_city, t.dest_city
            ORDER BY trip_count DESC LIMIT 10
        ");

        // Estatísticas por mês (últimos 6 meses)
        $monthlyStats = $this->fetchAll("
            SELECT DATE_FORMAT(t.departure_date,'%Y-%m') AS month,
                   COUNT(DISTINCT t.id) AS trips,
                   COUNT(DISTINCT CASE WHEN t.status='completed' THEN t.id END) AS completed,
                   COUNT(DISTINCT CASE WHEN t.status='cancelled' THEN t.id END) AS cancelled,
                   COALESCE(SUM(CASE WHEN b.status IN ('accepted','completed') THEN b.total_price ELSE 0 END), 0) AS revenue
            FROM trips t
            LEFT JOIN bookings b ON b.trip_id = t.id
            WHERE t.departure_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
              AND t.deleted_at IS NULL
            GROUP BY month ORDER BY month ASC
        ");

        // Crescimento de utilizadores (últimos 6 meses)
        $userGrowth = $this->fetchAll("
            SELECT DATE_FORMAT(created_at,'%Y-%m') AS month, COUNT(*) AS registrations
            FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
              AND deleted_at IS NULL
            GROUP BY month ORDER BY month ASC
        ");

        Response::ok([
            'users' => [
                'total'      => (int)$usersTotal,
                'drivers'    => (int)$driversTotal,
                'passengers' => (int)$passengersTotal,
                'blocked'    => (int)$blockedTotal,
                'online'     => (int)$onlineTotal,
            ],
            'trips' => [
                'total'     => (int)$tripsTotal,
                'today'     => (int)$tripsToday,
                'month'     => (int)$tripsMonth,
                'completed' => (int)$tripsCompleted,
                'cancelled' => (int)$tripsCancelled,
                'scheduled' => (int)$tripsScheduled,
                'active'    => (int)$tripsActive,
                'ongoing'   => (int)$tripsInProgress,
            ],
            'bookings' => [
                'total'   => (int)$bookingsTotal,
                'pending' => (int)$bookingsPending,
            ],
            'earnings' => [
                'today' => round((float)$earningsToday, 2),
                'month' => round((float)$earningsMonth, 2),
                'total' => round((float)$earningsTotal, 2),
                'estimated' => round((float)$estimatedRevenue, 2),
            ],
            'ratings' => [
                'average' => round((float)$avgRating, 2),
                'total'   => (int)$totalRatings,
            ],
            'top_drivers'    => $topDrivers,
            'top_passengers' => $topPassengers,
            'top_routes'     => $topRoutes,
            'monthly_stats'  => $monthlyStats,
            'user_growth'    => $userGrowth,
        ]);
    }

    // ── GET /admin/users ──────────────────────────────────────
    public function users(): void
    {
        $filters = [
            'role'       => Sanitizer::string($_GET['role']   ?? ''),
            'search'     => Sanitizer::string($_GET['search'] ?? ''),
            'is_blocked' => isset($_GET['blocked']) ? (int)$_GET['blocked'] : null,
        ];
        $page   = Paginator::parse();
        $result = $this->users->paginate($filters, $page['per_page'], $page['offset']);
        Response::paginated($result['data'], Paginator::meta($result['total'], $page['page'], $page['per_page']));
    }

    // ── PUT /admin/users/{uuid}/block ─────────────────────────
    public function blockUser(string $uuid): void
    {
        $data   = Sanitizer::requestBody();
        $target = $this->users->findByUuid($uuid);
        if (!$target) Response::notFound(__('users.not_found'));

        if ($target['role'] === 'admin') {
            Response::forbidden('Não é possível bloquear administradores.');
        }

        $this->users->update((int)$target['id'], [
            'is_blocked'     => 1,
            'blocked_reason' => Sanitizer::string($data['reason'] ?? ''),
            'blocked_at'     => date('Y-m-d H:i:s'),
        ]);

        ActivityLogService::log(
            'user_blocked',
            "Utilizador bloqueado: {$target['email']}",
            AuthMiddleware::id()
        );

        Response::ok(null, __('admin.user_blocked'));
    }

    // ── PUT /admin/users/{uuid}/unblock ───────────────────────
    public function unblockUser(string $uuid): void
    {
        $target = $this->users->findByUuid($uuid);
        if (!$target) Response::notFound(__('users.not_found'));

        $this->users->update((int)$target['id'], [
            'is_blocked'     => 0,
            'blocked_reason' => null,
            'blocked_at'     => null,
        ]);

        ActivityLogService::log(
            'user_unblocked',
            "Utilizador desbloqueado: {$target['email']}",
            AuthMiddleware::id()
        );

        Response::ok(null, __('admin.user_unblocked'));
    }

    // ── DELETE /admin/users/{uuid} ────────────────────────────
    public function deleteUser(string $uuid): void
    {
        $target = $this->users->findByUuid($uuid);
        if (!$target) Response::notFound(__('users.not_found'));

        if ($target['role'] === 'admin') {
            Response::forbidden('Não é possível eliminar administradores.');
        }

        $this->users->softDelete((int)$target['id']);
        ActivityLogService::log('user_deleted', "Utilizador eliminado: {$target['email']}", AuthMiddleware::id());
        Response::ok(null, __('admin.user_deleted'));
    }

    // ── GET /admin/trips ──────────────────────────────────────
    public function trips(): void
    {
        $filters = [
            'status'     => Sanitizer::string($_GET['status'] ?? ''),
            'origin_city'=> Sanitizer::string($_GET['origin'] ?? ''),
            'dest_city'  => Sanitizer::string($_GET['dest']   ?? ''),
            'search'     => Sanitizer::string($_GET['search'] ?? ''),
        ];
        $page   = Paginator::parse();
        $result = $this->trips->adminSearch($filters, $page['per_page'], $page['offset']);
        Response::paginated($result['data'], Paginator::meta($result['total'], $page['page'], $page['per_page']));
    }

    // ── DELETE /admin/trips/{uuid} ────────────────────────────
    public function deleteTrip(string $uuid): void
    {
        $trip = $this->trips->findByUuid($uuid);
        if (!$trip) Response::notFound(__('trips.not_found'));

        $this->trips->softDelete((int)$trip['id']);
        ActivityLogService::log('trip_deleted', "Viagem eliminada: {$trip['uuid']}", AuthMiddleware::id());
        Response::ok(null, __('admin.trip_deleted'));
    }

    // ── GET /admin/logs ───────────────────────────────────────
    public function logs(): void
    {
        $page    = Paginator::parse();
        $search  = Sanitizer::string($_GET['search'] ?? '');
        $action  = Sanitizer::string($_GET['action'] ?? '');

        $where   = ['1=1'];
        $params  = [];

        if ($search) {
            $where[]  = '(l.action LIKE ? OR l.description LIKE ?)';
            $like     = '%' . $search . '%';
            $params[] = $like;
            $params[] = $like;
        }
        if ($action) {
            $where[]  = 'l.action = ?';
            $params[] = $action;
        }

        $whereStr = 'WHERE ' . implode(' AND ', $where);

        $countStmt = $this->db->prepare("SELECT COUNT(*) FROM activity_logs l $whereStr");
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        $params[] = $page['per_page'];
        $params[] = $page['offset'];

        $stmt = $this->db->prepare("
            SELECT l.*, u.name AS user_name, u.email AS user_email
            FROM activity_logs l
            LEFT JOIN users u ON u.id = l.user_id
            $whereStr
            ORDER BY l.created_at DESC
            LIMIT ? OFFSET ?
        ");
        $stmt->execute($params);

        Response::paginated(
            $stmt->fetchAll(),
            Paginator::meta($total, $page['page'], $page['per_page'])
        );
    }

    // ── Helpers privados ──────────────────────────────────────
    private function scalar(string $sql): mixed
    {
        return $this->db->query($sql)->fetchColumn();
    }

    private function fetchAll(string $sql): array
    {
        return $this->db->query($sql)->fetchAll();
    }
}
