<?php

class DriverController
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    public function earnings(): void
    {
        $user = AuthMiddleware::user();
        if (($user['role'] ?? '') !== 'driver' && ($user['role'] ?? '') !== 'admin') {
            Response::forbidden(__('trips.not_driver'));
        }

        $driverId = (int)$user['id'];
        $stmt = $this->db->prepare("
            SELECT
                COALESCE(SUM(CASE WHEN DATE(t.departure_date) = CURDATE() THEN b.total_price ELSE 0 END), 0) AS today,
                COALESCE(SUM(CASE WHEN YEARWEEK(t.departure_date, 1) = YEARWEEK(CURDATE(), 1) THEN b.total_price ELSE 0 END), 0) AS this_week,
                COALESCE(SUM(CASE WHEN DATE_FORMAT(t.departure_date, '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m') THEN b.total_price ELSE 0 END), 0) AS this_month,
                COALESCE(SUM(b.total_price), 0) AS total,
                COUNT(DISTINCT CASE WHEN t.status = 'completed' THEN t.id END) AS trips_completed
            FROM bookings b
            JOIN trips t ON t.id = b.trip_id
            WHERE t.driver_id = ?
              AND b.status = 'completed'
              AND t.deleted_at IS NULL
        ");
        $stmt->execute([$driverId]);
        $row = $stmt->fetch() ?: [];

        $chartStmt = $this->db->prepare("
            SELECT DATE(t.departure_date) AS date,
                   COALESCE(SUM(b.total_price), 0) AS amount,
                   COUNT(DISTINCT t.id) AS trips
            FROM bookings b
            JOIN trips t ON t.id = b.trip_id
            WHERE t.driver_id = ?
              AND b.status = 'completed'
              AND t.deleted_at IS NULL
              AND t.departure_date >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)
            GROUP BY DATE(t.departure_date)
            ORDER BY DATE(t.departure_date)
        ");
        $chartStmt->execute([$driverId]);

        $total = (float)($row['total'] ?? 0);
        $tripsCompleted = (int)($row['trips_completed'] ?? 0);

        Response::ok([
            'today' => (float)($row['today'] ?? 0),
            'this_week' => (float)($row['this_week'] ?? 0),
            'this_month' => (float)($row['this_month'] ?? 0),
            'total' => $total,
            'trips_completed' => $tripsCompleted,
            'average_per_trip' => $tripsCompleted > 0 ? round($total / $tripsCompleted, 2) : 0,
            'chart_data' => array_map(fn(array $item) => [
                'date' => $item['date'],
                'amount' => (float)$item['amount'],
                'trips' => (int)$item['trips'],
            ], $chartStmt->fetchAll()),
        ]);
    }
}
