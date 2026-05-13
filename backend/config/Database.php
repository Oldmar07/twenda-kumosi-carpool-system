<?php
/**
 * TWENDA KUMOSI - Conexão com o Banco de Dados
 */

class Database
{
    private static ?PDO $instance = null;

    public static function getInstance(): PDO
    {
        if (self::$instance === null) {
            $cfg = require __DIR__ . '/db.php';

            $dsn = sprintf(
                'mysql:host=%s;port=%d;dbname=%s;charset=%s',
                $cfg['host'],
                $cfg['port'],
                $cfg['name'],
                $cfg['charset']
            );

            try {
                self::$instance = new PDO($dsn, $cfg['user'], $cfg['password'], $cfg['options']);
            } catch (PDOException $e) {
                Logger::error('DB connection failed: ' . $e->getMessage());
                Response::json(['error' => 'Database connection failed'], 500);
                exit;
            }
        }

        return self::$instance;
    }

    private function __clone() {}
}
