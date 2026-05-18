<?php
/**
 * TWENDA KUMOSI - Dashboard do Passageiro
 * controllers/PassengerDashboardController.php
 */

class PassengerDashboardController
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    public function stats(): void
    {
        $passengerId = $this->requirePassenger();
        $month = date('Y-m');

        $stmt = $this->db->prepare("
            SELECT
                COUNT(*) AS total_bookings,
                SUM(CASE WHEN b.status = 'completed' OR t.status = 'completed' THEN 1 ELSE 0 END) AS completed_trips,
                SUM(CASE WHEN b.status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_trips,
                SUM(CASE WHEN b.status IN ('pending','accepted') AND t.status IN ('scheduled','in_progress') THEN 1 ELSE 0 END) AS pending_trips,
                COALESCE(SUM(CASE WHEN DATE_FORMAT(COALESCE(p.paid_at, b.created_at), '%Y-%m') = ? AND b.status IN ('accepted','completed') AND COALESCE(p.status, 'completed') IN ('completed','pending') THEN COALESCE(p.amount, b.total_price) ELSE 0 END), 0) AS monthly_spent,
                COALESCE(SUM(CASE WHEN b.status IN ('accepted','completed') AND COALESCE(p.status, 'completed') IN ('completed','pending') THEN COALESCE(p.amount, b.total_price) ELSE 0 END), 0) AS total_spent,
                COUNT(DISTINCT r.id) AS reviews_made,
                COUNT(DISTINCT CASE WHEN driver_usage.ride_count >= 2 THEN t.driver_id END) AS favorite_drivers
            FROM bookings b
            JOIN trips t ON t.id = b.trip_id AND t.deleted_at IS NULL
            LEFT JOIN payments p ON p.booking_id = b.id AND p.payer_id = b.passenger_id
            LEFT JOIN ratings r ON r.trip_id = t.id AND r.rater_id = b.passenger_id
            LEFT JOIN (
                SELECT t2.driver_id, COUNT(*) AS ride_count
                FROM bookings b2
                JOIN trips t2 ON t2.id = b2.trip_id
                WHERE b2.passenger_id = ? AND b2.status IN ('accepted','completed')
                GROUP BY t2.driver_id
            ) driver_usage ON driver_usage.driver_id = t.driver_id
            WHERE b.passenger_id = ?
        ");
        $stmt->execute([$month, $passengerId, $passengerId]);
        $stats = $stmt->fetch() ?: [];

        Response::ok([
            'total_bookings' => (int)($stats['total_bookings'] ?? 0),
            'completed_trips' => (int)($stats['completed_trips'] ?? 0),
            'cancelled_trips' => (int)($stats['cancelled_trips'] ?? 0),
            'pending_trips' => (int)($stats['pending_trips'] ?? 0),
            'monthly_spent' => round((float)($stats['monthly_spent'] ?? 0), 2),
            'total_spent' => round((float)($stats['total_spent'] ?? 0), 2),
            'reviews_made' => (int)($stats['reviews_made'] ?? 0),
            'favorite_drivers' => (int)($stats['favorite_drivers'] ?? 0),
            'updated_at' => date(DATE_ATOM),
        ]);
    }

    public function charts(): void
    {
        $passengerId = $this->requirePassenger();

        $monthly = $this->fetchAll("
            SELECT DATE_FORMAT(t.departure_date, '%Y-%m') AS label,
                   COALESCE(SUM(CASE WHEN b.status IN ('accepted','completed') AND COALESCE(p.status, 'completed') IN ('completed','pending') THEN COALESCE(p.amount, b.total_price) ELSE 0 END), 0) AS spent,
                   COUNT(*) AS trips
            FROM bookings b
            JOIN trips t ON t.id = b.trip_id AND t.deleted_at IS NULL
            LEFT JOIN payments p ON p.booking_id = b.id AND p.payer_id = b.passenger_id
            WHERE b.passenger_id = ?
              AND t.departure_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
            GROUP BY label
            ORDER BY label ASC
        ", [$passengerId]);

        $weekly = $this->fetchAll("
            SELECT DATE_FORMAT(b.created_at, '%Y-%u') AS label, COUNT(*) AS bookings
            FROM bookings b
            JOIN trips t ON t.id = b.trip_id AND t.deleted_at IS NULL
            WHERE b.passenger_id = ?
              AND b.created_at >= DATE_SUB(NOW(), INTERVAL 8 WEEK)
            GROUP BY label
            ORDER BY label ASC
        ", [$passengerId]);

        $activity = $this->fetchAll("
            SELECT DATE_FORMAT(COALESCE(b.updated_at, b.created_at), '%Y-%m') AS label,
                   SUM(CASE WHEN b.status = 'pending' THEN 1 ELSE 0 END) AS pending,
                   SUM(CASE WHEN b.status = 'accepted' THEN 1 ELSE 0 END) AS accepted,
                   SUM(CASE WHEN b.status = 'completed' THEN 1 ELSE 0 END) AS completed,
                   SUM(CASE WHEN b.status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled
            FROM bookings b
            JOIN trips t ON t.id = b.trip_id AND t.deleted_at IS NULL
            WHERE b.passenger_id = ?
              AND b.created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
            GROUP BY label
            ORDER BY label ASC
        ", [$passengerId]);

        Response::ok([
            'monthly_spending' => array_map(fn($row) => [
                'label' => $row['label'],
                'amount' => round((float)$row['spent'], 2),
            ], $monthly),
            'trips_by_month' => array_map(fn($row) => [
                'label' => $row['label'],
                'count' => (int)$row['trips'],
            ], $monthly),
            'weekly_bookings' => array_map(fn($row) => [
                'label' => $row['label'],
                'count' => (int)$row['bookings'],
            ], $weekly),
            'monthly_activity' => array_map(fn($row) => [
                'label' => $row['label'],
                'pending' => (int)$row['pending'],
                'accepted' => (int)$row['accepted'],
                'completed' => (int)$row['completed'],
                'cancelled' => (int)$row['cancelled'],
            ], $activity),
        ]);
    }

    public function trips(): void
    {
        $passengerId = $this->requirePassenger();

        $upcoming = $this->fetchTrips($passengerId, "
            AND b.status IN ('pending','accepted')
            AND t.status IN ('scheduled','in_progress')
            AND TIMESTAMP(t.departure_date, t.departure_time) >= NOW()
            ORDER BY t.departure_date ASC, t.departure_time ASC
            LIMIT 8
        ");

        $history = $this->fetchTrips($passengerId, "
            AND (b.status IN ('completed','cancelled') OR t.status IN ('completed','cancelled'))
            ORDER BY t.departure_date DESC, t.departure_time DESC
            LIMIT 12
        ");

        $recent = $this->fetchTrips($passengerId, "
            ORDER BY COALESCE(b.updated_at, b.created_at) DESC
            LIMIT 8
        ");

        $routes = $this->fetchAll("
            SELECT t.id, t.uuid, t.origin_address, t.dest_address, t.origin_city, t.dest_city,
                   t.origin_lat, t.origin_lng, t.dest_lat, t.dest_lng,
                   t.departure_date, t.departure_time, t.status AS trip_status,
                   b.status AS booking_status
            FROM bookings b
            JOIN trips t ON t.id = b.trip_id AND t.deleted_at IS NULL
            WHERE b.passenger_id = ?
              AND (t.origin_lat IS NOT NULL OR t.dest_lat IS NOT NULL)
            ORDER BY t.departure_date DESC, t.departure_time DESC
            LIMIT 10
        ", [$passengerId]);

        Response::ok([
            'upcoming' => $upcoming,
            'history' => $history,
            'recent' => $recent,
            'routes' => $routes,
        ]);
    }

    public function bookings(): void
    {
        $passengerId = $this->requirePassenger();

        $bookings = $this->fetchAll("
            SELECT b.*, t.uuid AS trip_uuid, t.origin_address, t.dest_address, t.origin_city, t.dest_city,
                   t.departure_date, t.departure_time, t.price_per_seat, t.status AS trip_status,
                   d.uuid AS driver_uuid, d.name AS driver_name, d.avatar AS driver_avatar, d.average_rating AS driver_rating,
                   p.method AS payment_method, p.status AS payment_status, p.amount AS payment_amount, p.paid_at
            FROM bookings b
            JOIN trips t ON t.id = b.trip_id AND t.deleted_at IS NULL
            JOIN users d ON d.id = t.driver_id
            LEFT JOIN payments p ON p.booking_id = b.id AND p.payer_id = b.passenger_id
            WHERE b.passenger_id = ?
            ORDER BY b.created_at DESC
            LIMIT 12
        ", [$passengerId]);

        $payments = $this->fetchAll("
            SELECT p.*, b.uuid AS booking_uuid, t.origin_address, t.dest_address, t.departure_date, t.departure_time,
                   d.name AS driver_name
            FROM payments p
            JOIN bookings b ON b.id = p.booking_id
            JOIN trips t ON t.id = b.trip_id AND t.deleted_at IS NULL
            JOIN users d ON d.id = p.receiver_id
            WHERE p.payer_id = ?
            ORDER BY COALESCE(p.paid_at, p.created_at) DESC
            LIMIT 12
        ", [$passengerId]);

        Response::ok([
            'recent' => $bookings,
            'payments' => $payments,
        ]);
    }

    private function requirePassenger(): int
    {
        $user = AuthMiddleware::user();
        if (!$user || $user['role'] !== 'passenger') {
            Response::forbidden('Apenas passageiros podem aceder a esta dashboard.');
        }
        return (int)$user['id'];
    }

    private function fetchTrips(int $passengerId, string $tailSql): array
    {
        return $this->fetchAll("
            SELECT b.id AS booking_id, b.uuid AS booking_uuid, b.seats_booked, b.total_price,
                   b.status AS booking_status, b.created_at AS booked_at, b.updated_at AS booking_updated_at,
                   t.id AS trip_id, t.uuid AS trip_uuid, t.origin_address, t.dest_address, t.origin_city, t.dest_city,
                   t.origin_lat, t.origin_lng, t.dest_lat, t.dest_lng, t.departure_date, t.departure_time,
                   t.price_per_seat, t.distance_km, t.duration_minutes, t.status AS trip_status,
                   d.id AS driver_id, d.uuid AS driver_uuid, d.name AS driver_name, d.avatar AS driver_avatar,
                   d.average_rating AS driver_rating, d.car_model, d.car_plate, d.car_color,
                   r.score AS rating_score, r.comment AS rating_comment
            FROM bookings b
            JOIN trips t ON t.id = b.trip_id AND t.deleted_at IS NULL
            JOIN users d ON d.id = t.driver_id
            LEFT JOIN ratings r ON r.trip_id = t.id AND r.rater_id = b.passenger_id AND r.rated_id = t.driver_id
            WHERE b.passenger_id = ?
            $tailSql
        ", [$passengerId]);
    }

    private function fetchAll(string $sql, array $params = []): array
    {
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }
}
