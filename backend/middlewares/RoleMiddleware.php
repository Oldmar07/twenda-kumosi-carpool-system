<?php
/**
 * TWENDA KUMOSI - Middleware de Papel/Função
 * middlewares/RoleMiddleware.php
 */

class RoleMiddleware
{
    /**
     * Exige que o utilizador autenticado tenha um dos papéis fornecidos.
     */
    public static function requireRole(string ...$roles): void
    {
        $user = AuthMiddleware::user();
        if (!$user || !in_array($user['role'], $roles, true)) {
            Response::forbidden(__('errors.forbidden'));
        }
    }

    /**
     * Verifica se o utilizador autenticado é admin.
     */
    public static function isAdmin(): bool
    {
        $user = AuthMiddleware::user();
        return $user && $user['role'] === 'admin';
    }

    /**
     * Verifica se o utilizador autenticado é motorista.
     */
    public static function isDriver(): bool
    {
        $user = AuthMiddleware::user();
        return $user && $user['role'] === 'driver';
    }

    /**
     * Verifica se o utilizador autenticado é passageiro.
     */
    public static function isPassenger(): bool
    {
        $user = AuthMiddleware::user();
        return $user && $user['role'] === 'passenger';
    }
}
