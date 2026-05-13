<?php
/**
 * TWENDA KUMOSI - Serviço de Log de Atividades
 * services/ActivityLogService.php
 */

class ActivityLogService
{
    /**
     * Regista uma ação no log de atividades.
     */
    public static function log(
        string $action,
        string $description = '',
        ?int   $userId      = null,
        array  $data        = []
    ): void {
        try {
            $db = Database::getInstance();
            $db->prepare('
                INSERT INTO activity_logs (user_id, action, description, ip_address, user_agent, data)
                VALUES (?, ?, ?, ?, ?, ?)
            ')->execute([
                $userId ?? AuthMiddleware::id(),
                $action,
                $description,
                self::getIp(),
                substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 255),
                $data ? json_encode($data) : null,
            ]);
        } catch (Throwable $e) {
            Logger::error('ActivityLog failed: ' . $e->getMessage());
        }
    }

    private static function getIp(): string
    {
        return $_SERVER['HTTP_X_FORWARDED_FOR']
            ?? $_SERVER['REMOTE_ADDR']
            ?? 'unknown';
    }
}
