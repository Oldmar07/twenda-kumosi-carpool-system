<?php
/**
 * TWENDA KUMOSI - Logger
 * helpers/Logger.php
 */

class Logger
{
    private static function write(string $level, string $message, array $context = []): void
    {
        $cfg  = require __DIR__ . '/../config/app.php';
        $path = $cfg['log']['path'] . date('Y-m-d') . '.log';

        $entry = sprintf(
            "[%s] [%s] %s %s\n",
            date('Y-m-d H:i:s'),
            strtoupper($level),
            $message,
            $context ? json_encode($context, JSON_UNESCAPED_UNICODE) : ''
        );

        @file_put_contents($path, $entry, FILE_APPEND | LOCK_EX);
    }

    public static function debug(string $msg, array $ctx = []): void { self::write('debug', $msg, $ctx); }
    public static function info(string $msg, array $ctx = []): void  { self::write('info',  $msg, $ctx); }
    public static function warn(string $msg, array $ctx = []): void  { self::write('warn',  $msg, $ctx); }
    public static function error(string $msg, array $ctx = []): void { self::write('error', $msg, $ctx); }
}
