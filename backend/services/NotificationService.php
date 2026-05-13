<?php
/**
 * TWENDA KUMOSI - Serviço de Notificações
 * services/NotificationService.php
 */

class NotificationService
{
    /**
     * Cria uma notificação in-app para um utilizador.
     */
    public static function create(
        int    $userId,
        string $type,
        string $title,
        string $message,
        array  $data = []
    ): void {
        try {
            $db = Database::getInstance();
            $db->prepare('
                INSERT INTO notifications (uuid, user_id, type, title, message, data)
                VALUES (?, ?, ?, ?, ?, ?)
            ')->execute([
                UuidHelper::generate(),
                $userId,
                $type,
                $title,
                $message,
                $data ? json_encode($data) : null,
            ]);
        } catch (Throwable $e) {
            Logger::error('Failed to create notification: ' . $e->getMessage());
        }
    }

    public static function markRead(int $notificationId, int $userId): bool
    {
        $db = Database::getInstance();
        return $db->prepare(
            'UPDATE notifications SET read_at = NOW() WHERE id = ? AND user_id = ?'
        )->execute([$notificationId, $userId]);
    }

    public static function markAllRead(int $userId): void
    {
        $db = Database::getInstance();
        $db->prepare(
            'UPDATE notifications SET read_at = NOW() WHERE user_id = ? AND read_at IS NULL'
        )->execute([$userId]);
    }
}
