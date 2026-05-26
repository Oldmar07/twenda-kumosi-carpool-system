<?php
/**
 * TWENDA KUMOSI - Configuração Principal
 * config/app.php
 */

return [
    // Informações da Aplicação
    'name'      => 'Twenda Kumosi',
    'version'   => '1.0.0',
    'env'       => $_ENV['APP_ENV'] ?? 'development',
    'debug'     => filter_var($_ENV['APP_DEBUG'] ?? true, FILTER_VALIDATE_BOOLEAN),
    'url'       => $_ENV['APP_URL'] ?? 'http://localhost:8000',
    'timezone'  => 'Africa/Luanda',
    'charset'   => 'UTF-8',

    // JWT
    'jwt' => [
        'secret'            => $_ENV['JWT_SECRET'] ?? 'CHANGE_THIS_TO_A_VERY_STRONG_SECRET_KEY_256BITS',
        'algorithm'         => 'HS256',
        'access_ttl'        => (int)($_ENV['JWT_ACCESS_TTL'] ?? 3600),       // 1 hora
        'refresh_ttl'       => (int)($_ENV['JWT_REFRESH_TTL'] ?? 604800),    // 7 dias
    ],

    // Upload
    'upload' => [
        'path'          => __DIR__ . '/../uploads/',
        'max_size'      => 5 * 1024 * 1024, // 5MB
        'allowed_types' => ['image/jpeg', 'image/png', 'image/webp'],
        'allowed_ext'   => ['jpg', 'jpeg', 'png', 'webp'],
    ],

    // Paginação
    'google' => [
        'api_key' => $_ENV['GOOGLE_API_KEY'] ?? '',
    ],

    'pagination' => [
        'per_page'     => 15,
        'max_per_page' => 100,
    ],

    // Rate Limiting
    'rate_limit' => [
        'login'     => ['attempts' => 5,  'window' => 900],   // 5 tentativas / 15 min
        'register'  => ['attempts' => 10, 'window' => 900],   // 10 / 15 min
        'api'       => ['attempts' => 100, 'window' => 60],   // 100 / min
        'email'     => ($_ENV['APP_ENV'] ?? 'development') === 'development'
            ? ['attempts' => 30, 'window' => 3600]  // mais folgado para testes locais
            : ['attempts' => 3,  'window' => 3600], // 3 reenvios / hora
    ],

    // Idiomas suportados
    'languages' => ['pt', 'en'],
    'default_language' => 'pt',

    // Logs
    'log' => [
        'path'  => __DIR__ . '/../logs/',
        'level' => $_ENV['LOG_LEVEL'] ?? 'debug',
    ],
];
