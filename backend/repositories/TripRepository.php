<?php
/**
 * TWENDA KUMOSI - Repositório de Viagens
 * repositories/TripRepository.php
 */

class TripRepository
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    public function findById(int $id): ?array
    {
        $stmt = $this->db->prepare('
            SELECT t.*, u.uuid AS driver_uuid, u.name AS driver_name, u.avatar AS driver_avatar,
                   u.average_rating AS driver_rating, u.total_trips AS driver_total_trips,
                   u.cancellation_rate AS driver_cancellation_rate,
                   u.email_verified, u.phone_verified, u.identity_verified,
                   u.car_model, u.car_plate, u.car_color
            FROM trips t
            JOIN users u ON u.id = t.driver_id
            WHERE t.id = ? AND t.deleted_at IS NULL
        ');
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    public function findByUuid(string $uuid): ?array
    {
        $stmt = $this->db->prepare('
            SELECT t.*, u.uuid AS driver_uuid, u.name AS driver_name, u.avatar AS driver_avatar,
                   u.average_rating AS driver_rating, u.total_trips AS driver_total_trips,
                   u.cancellation_rate AS driver_cancellation_rate,
                   u.email_verified, u.phone_verified, u.identity_verified,
                   u.car_model, u.car_plate, u.car_color
            FROM trips t
            JOIN users u ON u.id = t.driver_id
            WHERE t.uuid = ? AND t.deleted_at IS NULL
        ');
        $stmt->execute([$uuid]);
        return $stmt->fetch() ?: null;
    }

    public function create(array $data): int
    {
        $stmt = $this->db->prepare('
            INSERT INTO trips (
                uuid, driver_id, origin_address, origin_city, origin_lat, origin_lng,
                dest_address, dest_city, dest_lat, dest_lng,
                departure_date, departure_time, price_per_seat,
                total_seats, available_seats, distance_km, duration_minutes,
                description, luggage_allowed, pets_allowed, smoking_allowed,
                pickup_points, dropoff_points, stops, conversation_preference,
                air_conditioning, music_allowed, booking_mode
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            $data['uuid'],
            $data['driver_id'],
            $data['origin_address'],
            $data['origin_city'],
            $data['origin_lat']    ?? null,
            $data['origin_lng']    ?? null,
            $data['dest_address'],
            $data['dest_city'],
            $data['dest_lat']      ?? null,
            $data['dest_lng']      ?? null,
            $data['departure_date'],
            $data['departure_time'],
            $data['price_per_seat'],
            $data['total_seats'],
            $data['total_seats'], // available = total inicialmente
            $data['distance_km']      ?? null,
            $data['duration_minutes'] ?? null,
            $data['description']      ?? null,
            (int)($data['luggage_allowed'] ?? 1),
            (int)($data['pets_allowed']    ?? 0),
            (int)($data['smoking_allowed'] ?? 0),
            $data['pickup_points'] ?? null,
            $data['dropoff_points'] ?? null,
            $data['stops'] ?? null,
            $data['conversation_preference'] ?? 'flexible',
            (int)($data['air_conditioning'] ?? 0),
            (int)($data['music_allowed'] ?? 0),
            $data['booking_mode'] ?? 'manual',
        ]);
        return (int)$this->db->lastInsertId();
    }

    public function duplicateExists(int $driverId, array $data, ?int $ignoreId = null): bool
    {
        $sql = "
            SELECT COUNT(*) FROM trips
            WHERE driver_id = ?
              AND origin_city = ?
              AND dest_city = ?
              AND departure_date = ?
              AND departure_time = ?
              AND status IN ('scheduled','in_progress')
              AND deleted_at IS NULL
        ";
        $params = [
            $driverId,
            $data['origin_city'],
            $data['dest_city'],
            $data['departure_date'],
            $data['departure_time'],
        ];
        if ($ignoreId !== null) {
            $sql .= ' AND id <> ?';
            $params[] = $ignoreId;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return (int)$stmt->fetchColumn() > 0;
    }

    public function update(int $id, array $fields): bool
    {
        $allowed = [
            'origin_address', 'origin_city', 'origin_lat', 'origin_lng',
            'dest_address', 'dest_city', 'dest_lat', 'dest_lng',
            'departure_date', 'departure_time', 'price_per_seat',
            'total_seats', 'available_seats', 'description',
            'luggage_allowed', 'pets_allowed', 'smoking_allowed',
            'status', 'cancelled_reason', 'cancelled_at',
            'distance_km', 'duration_minutes',
            'pickup_points', 'dropoff_points', 'stops',
            'conversation_preference', 'air_conditioning', 'music_allowed',
            'booking_mode',
        ];

        $set = $values = [];
        foreach ($fields as $col => $val) {
            if (in_array($col, $allowed, true)) {
                $set[]    = "`$col` = ?";
                $values[] = $val;
            }
        }
        if (empty($set)) return false;

        $values[] = $id;
        return $this->db->prepare(
            'UPDATE trips SET ' . implode(', ', $set) . ' WHERE id = ?'
        )->execute($values);
    }

    public function softDelete(int $id): bool
    {
        return $this->db->prepare(
            'UPDATE trips SET deleted_at = NOW() WHERE id = ?'
        )->execute([$id]);
    }

    /**
     * Pesquisa e filtra viagens disponíveis.
     */
    public function search(array $filters = [], int $limit = 15, int $offset = 0): array
    {
        $where  = ["t.deleted_at IS NULL", "t.status = 'scheduled'", "t.available_seats > 0", "t.departure_date >= CURDATE()"];
        $params = [];

        if (!empty($filters['origin_city'])) {
            $where[]  = 'LOWER(t.origin_city) LIKE ?';
            $params[] = '%' . strtolower($filters['origin_city']) . '%';
        }
        if (!empty($filters['dest_city'])) {
            $where[]  = 'LOWER(t.dest_city) LIKE ?';
            $params[] = '%' . strtolower($filters['dest_city']) . '%';
        }
        if (!empty($filters['departure_date'])) {
            $where[]  = 't.departure_date = ?';
            $params[] = $filters['departure_date'];
        }
        if (!empty($filters['min_price'])) {
            $where[]  = 't.price_per_seat >= ?';
            $params[] = (float)$filters['min_price'];
        }
        if (!empty($filters['max_price'])) {
            $where[]  = 't.price_per_seat <= ?';
            $params[] = (float)$filters['max_price'];
        }
        if (!empty($filters['seats'])) {
            $where[]  = 't.available_seats >= ?';
            $params[] = (int)$filters['seats'];
        }

        $whereStr = 'WHERE ' . implode(' AND ', $where);

        $countStmt = $this->db->prepare(
            "SELECT COUNT(*) FROM trips t $whereStr"
        );
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        $params[] = $limit;
        $params[] = $offset;

        $stmt = $this->db->prepare("
            SELECT t.*, u.uuid AS driver_uuid, u.name AS driver_name, u.avatar AS driver_avatar,
                   u.average_rating AS driver_rating, u.total_trips AS driver_total_trips,
                   u.cancellation_rate AS driver_cancellation_rate,
                   u.email_verified, u.phone_verified, u.identity_verified,
                   u.car_model, u.car_color
            FROM trips t
            JOIN users u ON u.id = t.driver_id
            $whereStr
            ORDER BY t.departure_date ASC, t.departure_time ASC
            LIMIT ? OFFSET ?
        ");
        $stmt->execute($params);

        return ['total' => $total, 'data' => $stmt->fetchAll()];
    }

    /**
     * Listagem administrativa: inclui viagens antigas, sem vagas e todos os estados.
     */
    public function adminSearch(array $filters = [], int $limit = 15, int $offset = 0): array
    {
        $where  = ['t.deleted_at IS NULL'];
        $params = [];

        if (!empty($filters['status'])) {
            $where[] = 't.status = ?';
            $params[] = $filters['status'];
        }

        if (!empty($filters['origin_city'])) {
            $where[] = 'LOWER(t.origin_city) LIKE ?';
            $params[] = '%' . strtolower($filters['origin_city']) . '%';
        }

        if (!empty($filters['dest_city'])) {
            $where[] = 'LOWER(t.dest_city) LIKE ?';
            $params[] = '%' . strtolower($filters['dest_city']) . '%';
        }

        if (!empty($filters['search'])) {
            $where[] = '(LOWER(t.origin_address) LIKE ? OR LOWER(t.origin_city) LIKE ? OR LOWER(t.dest_address) LIKE ? OR LOWER(t.dest_city) LIKE ? OR LOWER(u.name) LIKE ?)';
            $like = '%' . strtolower($filters['search']) . '%';
            array_push($params, $like, $like, $like, $like, $like);
        }

        $whereStr = 'WHERE ' . implode(' AND ', $where);

        $countStmt = $this->db->prepare("
            SELECT COUNT(*)
            FROM trips t
            JOIN users u ON u.id = t.driver_id
            $whereStr
        ");
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        $params[] = $limit;
        $params[] = $offset;

        $stmt = $this->db->prepare("
            SELECT t.*, u.uuid AS driver_uuid, u.name AS driver_name, u.avatar AS driver_avatar,
                   u.average_rating AS driver_rating, u.total_trips AS driver_total_trips,
                   u.cancellation_rate AS driver_cancellation_rate,
                   u.email_verified, u.phone_verified, u.identity_verified,
                   u.car_model, u.car_plate, u.car_color
            FROM trips t
            JOIN users u ON u.id = t.driver_id
            $whereStr
            ORDER BY t.departure_date DESC, t.departure_time DESC
            LIMIT ? OFFSET ?
        ");
        $stmt->execute($params);

        return ['total' => $total, 'data' => $stmt->fetchAll()];
    }

    /**
     * Viagens do motorista autenticado.
     */
    public function byDriver(int $driverId, string $status = '', int $limit = 15, int $offset = 0): array
    {
        $where  = ['t.driver_id = ?', 't.deleted_at IS NULL'];
        $params = [$driverId];

        if ($status) {
            $where[]  = 't.status = ?';
            $params[] = $status;
        }

        $whereStr = 'WHERE ' . implode(' AND ', $where);

        $countStmt = $this->db->prepare("SELECT COUNT(*) FROM trips t $whereStr");
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        $params[] = $limit;
        $params[] = $offset;

        $stmt = $this->db->prepare("
            SELECT t.*,
                   (SELECT COUNT(*) FROM bookings b WHERE b.trip_id = t.id AND b.status = 'accepted') AS accepted_bookings
            FROM trips t
            $whereStr
            ORDER BY t.departure_date DESC
            LIMIT ? OFFSET ?
        ");
        $stmt->execute($params);

        return ['total' => $total, 'data' => $stmt->fetchAll()];
    }

    /**
     * Decrementa/incrementa vagas disponíveis.
     */
    public function adjustSeats(int $tripId, int $delta): void
    {
        $stmt = $this->db->prepare(
            'UPDATE trips
             SET available_seats = available_seats + ?
             WHERE id = ?
               AND available_seats + ? >= 0
               AND available_seats + ? <= total_seats'
        );
        $stmt->execute([$delta, $tripId, $delta, $delta]);
        if ($stmt->rowCount() !== 1) {
            throw new RuntimeException('Seat update would make availability inconsistent.');
        }
    }
}
