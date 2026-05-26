<?php
/**
 * TWENDA KUMOSI - Configuração de Email
 * config/mail.php
 */

return [
    'driver'        => $_ENV['MAIL_DRIVER'] ?? 'smtp',
    'host'          => $_ENV['MAIL_HOST']   ?? 'smtp.mailtrap.io',
    'port'          => (int)($_ENV['MAIL_PORT'] ?? 587),
    'username'      => $_ENV['MAIL_USERNAME'] ?? '',
    'password'      => $_ENV['MAIL_PASSWORD'] ?? '',
    'encryption'    => $_ENV['MAIL_ENCRYPTION'] ?? 'tls',
    'from_address'  => $_ENV['MAIL_FROM_ADDRESS'] ?? 'noreply@twenda.ao',
    'from_name'     => $_ENV['MAIL_FROM_NAME'] ?? 'Twenda Kumosi',
    'reply_to'      => $_ENV['MAIL_REPLY_TO'] ?? 'suporte@twenda.ao',
    'frontend_url'  => $_ENV['FRONTEND_URL'] ?? 'http://localhost:4200',

    // Verificação de email
    'verification_ttl'  => 24 * 3600, // 24 horas
    'reset_ttl'         => 2  * 3600, // 2 horas
];
