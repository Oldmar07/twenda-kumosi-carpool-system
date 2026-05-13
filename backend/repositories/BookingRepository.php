<?php
/**
 * TWENDA KUMOSI - Repositório de Reservas
 * repositories/BookingRepository.php
 */

class BookingRepository
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    public function findById(int $id): ?array
    {
        $stmt = $this->db->prepare('
            SELECT b.*,
                   t.origin_address, t.dest_address, t.departure_date,
                   t.departure_time, t.price_per_seat, t.driver_id,
                   p.name AS passenger_name, p.avatar AS passenger_avatar,
                   d.name AS driver_name
            FROM bookings b
            JOIN trips   t ON t.id = b.trip_id
            JOIN users   p ON p.id = b.passenger_id
            JOIN users   d ON d.id = t.driver_id
            WHERE b.id = ?
        ');
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    public function findByUuid(string $uuid): ?array
    {
        if (ctype_digit($uuid)) {
            return $this->findById((int)$uuid);
        }

        $stmt = $this->db->prepare('
            SELECT b.*,
                   t.origin_address, t.dest_address, t.departure_date,
                   t.departure_time, t.price_per_seat, t.driver_id,
                   p.name AS passenger_name, p.avatar AS passenger_avatar,
                   d.name AS driver_name
            FROM bookings b
            JOIN trips   t ON t.id = b.trip_id
            JOIN users   p ON p.id = b.passenger_id
            JOIN users   d ON d.id = t.driver_id
            WHERE b.uuid = ?
        ');
        $stmt->execute([$uuid]);
        return $stmt->fetch() ?: null;
    }

    public function existsForPassenger(int $tripId, int $passengerId): bool
    {
        $stmt = $this->db->prepare(
            "SELECT COUNT(*) FROM bookings
             WHERE trip_id = ? AND passenger_id = ? AND status NOT IN ('rejected','cancelled')"
        );
        $stmt->execute([$tripId, $passengerId]);
        return (int)$stmt->fetchColumn() > 0;
    }

    public function create(array $data): int
    {
        $stmt = $this->db->prepare('
            INSERT INTO bookings (uuid, trip_id, passenger_id, seats_booked, total_price, status, message)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            $data['uuid'],
            $data['trip_id'],
            $data['passenger_id'],
            $data['seats_booked'] ?? 1,
            $data['total_price'],
            $data['status'] ?? 'pending',
            $data['message'] ?? null,
        ]);
        return (int)$this->db->lastInsertId();
    }

    public function updateStatus(int $id, string $status, array $extra = []): bool
    {
        $allowed = ['pending', 'accepted', 'rejected', 'cancelled', 'completed'];
        if (!in_array($status, $allowed, true)) return false;

        $set    = ['status = ?'];
        $values = [$status];

        if ($status === 'cancelled') {
            $set[]    = 'cancelled_at = NOW()';
            if (!empty($extra['cancelled_by'])) { $set[] = 'cancelled_by = ?'; $values[] = $extra['cancelled_by']; }
            if (!empty($extra['cancel_reason'])) { $set[] = 'cancel_reason = ?'; $values[] = $extra['cancel_reason']; }
        }

        $values[] = $id;
        return $this->db->prepare(
            'UPDATE bookings SET ' . implode(', ', $set) . ' WHERE id = ?'
        )->execute($values);
    }

    /**
     * Reservas do passageiro ou motorista autenticado.
     */
    public function paginate(array $filters = [], int $limit = 15, int $offset = 0): array
    {
        $where  = ['1=1'];
        $params = [];

        if (!empty($filters['passenger_id'])) {
            $where[]  = 'b.passenger_id = ?';
            $params[] = $filters['passenger_id'];
        }
        if (!empty($filters['driver_id'])) {
            $where[]  = 't.driver_id = ?';
            $params[] = $filters['driver_id'];
        }
        if (!empty($filters['status'])) {
            $where[]  = 'b.status = ?';
            $params[] = $filters['status'];
        }

        $whereStr = 'WHERE ' . implode(' AND ', $where);

        $countStmt = $this->db->prepare(
            "SELECT COUNT(*) FROM bookings b JOIN trips t ON t.id = b.trip_id $whereStr"
        );
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        $params[] = $limit;
        $params[] = $offset;

        $stmt = $this->db->prepare("
            SELECT b.*,
                   t.origin_address, t.dest_address, t.departure_date, t.departure_time,
                   t.driver_id, d.name AS driver_name, p.name AS passenger_name
            FROM bookings b
            JOIN trips t ON t.id = b.trip_id
            JOIN users d ON d.id = t.driver_id
            JOIN users p ON p.id = b.passenger_id
            $whereStr
            ORDER BY b.created_at DESC
            LIMIT ? OFFSET ?
        ");
        $stmt->execute($params);

        return ['total' => $total, 'data' => $stmt->fetchAll()];
    }

    public function countAccepted(int $tripId): int
    {
        $stmt = $this->db->prepare(
            "SELECT SUM(seats_booked) FROM bookings WHERE trip_id = ? AND status = 'accepted'"
        );
        $stmt->execute([$tripId]);
        return (int)$stmt->fetchColumn();
    }
}
