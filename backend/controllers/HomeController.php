<?php

class HomeController
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    public function index(): void
    {
        Response::ok([
            'popular_trips' => $this->popularTrips(),
            'featured_drivers' => $this->featuredDrivers(),
            'stats' => $this->stats(),
        ]);
    }

    private function popularTrips(): array
    {
        $rows = $this->tripRows("t.status = 'scheduled' AND t.available_seats > 0 AND t.departure_date >= CURDATE()");

        if (!$rows) {
            $rows = $this->tripRows("t.available_seats > 0");
        }

        return $rows;
    }

    private function tripRows(string $extraWhere): array
    {
        $stmt = $this->db->prepare("
            SELECT t.*, u.uuid AS driver_uuid, u.name AS driver_name, u.avatar AS driver_avatar,
                   u.average_rating AS driver_rating, u.total_trips AS driver_total_trips,
                   u.car_model, u.car_plate, u.car_color
            FROM trips t
            JOIN users u ON u.id = t.driver_id
            WHERE t.deleted_at IS NULL
              AND u.deleted_at IS NULL
              AND $extraWhere
            ORDER BY
              CASE WHEN t.departure_date >= CURDATE() THEN 0 ELSE 1 END,
              t.departure_date DESC,
              t.departure_time DESC
            LIMIT 3
        ");
        $stmt->execute();
        return $stmt->fetchAll();
    }

    private function featuredDrivers(): array
    {
        $stmt = $this->db->prepare("
            SELECT u.id, u.uuid, u.name, u.avatar, u.average_rating, u.total_trips,
                   u.car_model, u.car_plate, u.car_color,
                   GREATEST(0, YEAR(CURDATE()) - YEAR(u.created_at)) AS years_on_platform,
                   COUNT(t.id) AS published_trips
            FROM users u
            LEFT JOIN trips t ON t.driver_id = u.id AND t.deleted_at IS NULL
            WHERE u.role = 'driver'
              AND u.deleted_at IS NULL
              AND COALESCE(u.is_blocked, 0) = 0
            GROUP BY u.id, u.uuid, u.name, u.avatar, u.average_rating, u.total_trips,
                     u.car_model, u.car_plate, u.car_color, u.created_at
            ORDER BY u.average_rating DESC, published_trips DESC, u.created_at DESC
            LIMIT 4
        ");
        $stmt->execute();
        return $stmt->fetchAll();
    }

    private function stats(): array
    {
        $users = (int)$this->scalar("SELECT COUNT(*) FROM users WHERE deleted_at IS NULL");
        $trips = (int)$this->scalar("SELECT COUNT(*) FROM trips WHERE deleted_at IS NULL");
        $rating = (float)$this->scalar("SELECT COALESCE(AVG(average_rating), 0) FROM users WHERE role = 'driver' AND average_rating > 0 AND deleted_at IS NULL");
        $provinces = (int)$this->scalar("SELECT COUNT(DISTINCT origin_city) FROM trips WHERE deleted_at IS NULL AND origin_city IS NOT NULL AND origin_city <> ''");

        return [
            'users' => $users,
            'trips' => $trips,
            'rating' => round($rating, 1),
            'provinces' => $provinces,
        ];
    }

    private function scalar(string $sql): mixed
    {
        return $this->db->query($sql)->fetchColumn();
    }
}
