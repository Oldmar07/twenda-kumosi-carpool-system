<?php
/**
 * TWENDA KUMOSI - Ponto de Entrada da API
 * index.php
 *
 * Todas as requisições passam por aqui.
 */

declare(strict_types=1);

// ── Configurações de tempo e charset ─────────────────────────
date_default_timezone_set('Africa/Luanda');
mb_internal_encoding('UTF-8');

// ── Carrega variáveis de ambiente ────────────────────────────
$envFile = __DIR__ . '/.env';
if (file_exists($envFile)) {
    foreach (file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        if (str_starts_with(trim($line), '#') || !str_contains($line, '=')) continue;
        [$key, $value] = explode('=', $line, 2);
        $_ENV[trim($key)] = trim($value, " \t\n\r\0\x0B\"'");
    }
}

// ── Autoloader simples ────────────────────────────────────────
spl_autoload_register(function (string $class): void {
    $dirs = [
        __DIR__ . '/config/',
        __DIR__ . '/controllers/',
        __DIR__ . '/services/',
        __DIR__ . '/repositories/',
        __DIR__ . '/middlewares/',
        __DIR__ . '/helpers/',
    ];
    foreach ($dirs as $dir) {
        $file = $dir . $class . '.php';
        if (file_exists($file)) {
            require_once $file;
            return;
        }
    }
});

// ── Headers CORS & JSON ───────────────────────────────────────
header('Content-Type: application/json; charset=UTF-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Language');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('X-XSS-Protection: 1; mode=block');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// ── Tratamento global de erros ────────────────────────────────
set_exception_handler(function (Throwable $e): void {
    Logger::error('Unhandled exception: ' . $e->getMessage(), [
        'file'  => $e->getFile(),
        'line'  => $e->getLine(),
        'trace' => $e->getTraceAsString(),
    ]);
    $debug = (bool)($_ENV['APP_DEBUG'] ?? false);
    $body  = ['error' => 'Internal server error'];
    if ($debug) {
        $body['message'] = $e->getMessage();
        $body['file']    = $e->getFile() . ':' . $e->getLine();
    }
    Response::json($body, 500);
});

set_error_handler(function (int $severity, string $message, string $file, int $line): bool {
    throw new ErrorException($message, 0, $severity, $file, $line);
});

// ── Carrega dependências core ─────────────────────────────────
require_once __DIR__ . '/helpers/Response.php';
require_once __DIR__ . '/helpers/Logger.php';
require_once __DIR__ . '/helpers/JWT.php';
require_once __DIR__ . '/helpers/Validator.php';
require_once __DIR__ . '/helpers/Sanitizer.php';
require_once __DIR__ . '/helpers/UuidHelper.php';
require_once __DIR__ . '/helpers/Paginator.php';
require_once __DIR__ . '/config/Database.php';
require_once __DIR__ . '/services/MailService.php';
require_once __DIR__ . '/services/GeoService.php';

// ── Roteador ──────────────────────────────────────────────────
require_once __DIR__ . '/routes/router.php';
