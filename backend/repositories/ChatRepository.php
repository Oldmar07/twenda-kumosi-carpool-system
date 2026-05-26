<?php

class ChatRepository
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    public function conversationsForUser(int $userId): array
    {
        $stmt = $this->db->prepare('
            SELECT c.*,
                   t.origin_address, t.dest_address, t.departure_date, t.departure_time,
                   d.name AS driver_name, d.avatar AS driver_avatar,
                   p.name AS passenger_name, p.avatar AS passenger_avatar,
                   m.body AS last_message, m.type AS last_message_type, m.created_at AS last_message_at
            FROM conversations c
            JOIN (
                SELECT MAX(id) AS id
                FROM conversations
                WHERE driver_id = ? OR passenger_id = ?
                GROUP BY driver_id, passenger_id
            ) latest ON latest.id = c.id
            JOIN trips t ON t.id = c.trip_id
            JOIN users d ON d.id = c.driver_id
            JOIN users p ON p.id = c.passenger_id
            LEFT JOIN chat_messages m ON m.id = (
                SELECT cm.id FROM chat_messages cm
                WHERE cm.conversation_id = c.id
                ORDER BY cm.created_at DESC, cm.id DESC
                LIMIT 1
            )
            ORDER BY COALESCE(m.created_at, c.created_at) DESC
        ');
        $stmt->execute([$userId, $userId]);
        return $stmt->fetchAll();
    }

    public function findForUser(string $key, int $userId): ?array
    {
        $where = ctype_digit($key) ? 'c.id = ?' : 'c.uuid = ?';
        $stmt = $this->db->prepare("
            SELECT c.*,
                   t.origin_address, t.dest_address, t.departure_date, t.departure_time,
                   d.name AS driver_name, d.avatar AS driver_avatar,
                   p.name AS passenger_name, p.avatar AS passenger_avatar
            FROM conversations c
            JOIN trips t ON t.id = c.trip_id
            JOIN users d ON d.id = c.driver_id
            JOIN users p ON p.id = c.passenger_id
            WHERE $where AND (c.driver_id = ? OR c.passenger_id = ?)
            LIMIT 1
        ");
        $stmt->execute([$key, $userId, $userId]);
        return $stmt->fetch() ?: null;
    }

    public function findByBookingForUser(string $bookingKey, int $userId): ?array
    {
        $where = ctype_digit($bookingKey) ? 'b.id = ?' : 'b.uuid = ?';
        $stmt = $this->db->prepare("
            SELECT c.*
            FROM bookings b
            JOIN trips t ON t.id = b.trip_id
            JOIN conversations c ON c.driver_id = t.driver_id AND c.passenger_id = b.passenger_id
            WHERE $where AND (c.driver_id = ? OR c.passenger_id = ?)
            ORDER BY c.id DESC
            LIMIT 1
        ");
        $stmt->execute([$bookingKey, $userId, $userId]);
        return $stmt->fetch() ?: null;
    }

    public function messages(int $conversationId, int $limit = 80): array
    {
        $stmt = $this->db->prepare('
            SELECT m.*, u.name AS sender_name, u.avatar AS sender_avatar
            FROM chat_messages m
            JOIN users u ON u.id = m.sender_id
            WHERE m.conversation_id = ?
            ORDER BY m.created_at DESC, m.id DESC
            LIMIT ?
        ');
        $stmt->execute([$conversationId, $limit]);
        return array_reverse($stmt->fetchAll());
    }

    public function createMessage(int $conversationId, int $senderId, array $data): int
    {
        $stmt = $this->db->prepare('
            INSERT INTO chat_messages (uuid, conversation_id, sender_id, type, body, latitude, longitude)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            UuidHelper::generate(),
            $conversationId,
            $senderId,
            $data['type'] ?? 'text',
            $data['body'] ?? null,
            $data['latitude'] ?? null,
            $data['longitude'] ?? null,
        ]);
        return (int)$this->db->lastInsertId();
    }
}
