<?php
/**
 * TWENDA KUMOSI - Middleware de Autenticação
 * middlewares/AuthMiddleware.php
 */

class AuthMiddleware
{
    /**
     * Valida o JWT e injeta o utilizador autenticado em $GLOBALS['auth_user'].
     * Encerra com 401 se inválido.
     */
    public static function handle(): bool
    {
        $token = JWT::fromRequest();

        if (!$token) {
            Response::unauthorized(__('errors.unauthorized'));
        }

        try {
            $payload = JWT::decode($token);
        } catch (RuntimeException $e) {
            Response::unauthorized($e->getMessage());
        }

        if (($payload['type'] ?? '') !== 'access') {
            Response::unauthorized('Invalid token type');
        }

        // Carrega utilizador da BD
        $db   = Database::getInstance();
        $stmt = $db->prepare('SELECT * FROM users WHERE id = ? AND deleted_at IS NULL LIMIT 1');
        $stmt->execute([$payload['sub'] ?? 0]);
        $user = $stmt->fetch();

        if (!$user) {
            Response::unauthorized(__('errors.unauthorized'));
        }

        if ($user['is_blocked']) {
            Response::forbidden(__('auth.account_blocked'));
        }

        if (!$user['is_active']) {
            Response::forbidden(__('auth.account_inactive'));
        }

        // Armazena o utilizador autenticado globalmente
        $GLOBALS['auth_user'] = $user;

        $touch = $db->prepare('UPDATE users SET last_seen_at = NOW() WHERE id = ?');
        $touch->execute([(int)$user['id']]);

        return true;
    }

    /**
     * Retorna o utilizador autenticado atual.
     */
    public static function user(): ?array
    {
        return $GLOBALS['auth_user'] ?? null;
    }

    /**
     * Retorna o ID do utilizador autenticado.
     */
    public static function id(): ?int
    {
        return isset($GLOBALS['auth_user']) ? (int)$GLOBALS['auth_user']['id'] : null;
    }
}
