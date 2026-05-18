<?php
/**
 * TWENDA KUMOSI - Middleware de Rate Limiting
 * middlewares/RateLimitMiddleware.php
 */

class RateLimitMiddleware
{
    /**
     * Limita requisições por IP para um determinado contexto.
     */
    public static function handle(string $action = 'api'): void
    {
        $cfg        = require __DIR__ . '/../config/app.php';
        $limit      = $cfg['rate_limit'][$action] ?? ['attempts' => 60, 'window' => 60];
        $identifier = self::getIdentifier();

        $db   = Database::getInstance();

        // Limpa entradas expiradas
        $db->prepare('DELETE FROM rate_limits WHERE expires_at < NOW()')->execute();

        // Tenta encontrar registro atual
        $stmt = $db->prepare(
            'SELECT * FROM rate_limits WHERE identifier = ? AND action = ? LIMIT 1'
        );
        $stmt->execute([$identifier, $action]);
        $row = $stmt->fetch();

        if (!$row) {
            // Cria novo registro
            $exp = date('Y-m-d H:i:s', time() + $limit['window']);
            $db->prepare(
                'INSERT INTO rate_limits (identifier, action, attempts, expires_at) VALUES (?, ?, 1, ?)'
            )->execute([$identifier, $action, $exp]);
            return;
        }

        if ((int)$row['attempts'] >= $limit['attempts']) {
            header('Retry-After: ' . $limit['window']);
            Response::tooMany(__('errors.rate_limit'));
        }

        $db->prepare(
            'UPDATE rate_limits SET attempts = attempts + 1 WHERE id = ?'
        )->execute([$row['id']]);
    }

    public static function clear(string $action = 'api'): void
    {
        $db = Database::getInstance();
        $db->prepare('DELETE FROM rate_limits WHERE identifier = ? AND action = ?')
            ->execute([self::getIdentifier(), $action]);
    }

    private static function getIdentifier(): string
    {
        return $_SERVER['HTTP_X_FORWARDED_FOR']
            ?? $_SERVER['REMOTE_ADDR']
            ?? 'unknown';
    }
}
