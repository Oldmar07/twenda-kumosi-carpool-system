<?php
/**
 * TWENDA KUMOSI - JWT Helper
 * helpers/JWT.php
 *
 * Implementação manual de JWT HS256 sem dependências externas.
 */

class JWT
{
    private static string $secret;
    private static string $algorithm = 'HS256';

    private static function getSecret(): string
    {
        if (empty(self::$secret)) {
            $cfg = require __DIR__ . '/../config/app.php';
            self::$secret = $cfg['jwt']['secret'];
        }
        return self::$secret;
    }

    /**
     * Gera um Access Token JWT.
     */
    public static function generateAccessToken(array $payload): string
    {
        $cfg = require __DIR__ . '/../config/app.php';
        $payload['iat'] = time();
        $payload['exp'] = time() + $cfg['jwt']['access_ttl'];
        $payload['type'] = 'access';
        return self::encode($payload);
    }

    /**
     * Gera um Refresh Token JWT.
     */
    public static function generateRefreshToken(array $payload): string
    {
        $cfg = require __DIR__ . '/../config/app.php';
        $payload['iat']  = time();
        $payload['exp']  = time() + $cfg['jwt']['refresh_ttl'];
        $payload['type'] = 'refresh';
        $payload['jti']  = bin2hex(random_bytes(16)); // ID único
        return self::encode($payload);
    }

    /**
     * Codifica um token JWT.
     */
    public static function encode(array $payload): string
    {
        $header  = self::base64url(json_encode(['typ' => 'JWT', 'alg' => self::$algorithm]));
        $payload = self::base64url(json_encode($payload));
        $sig     = self::base64url(hash_hmac('sha256', "$header.$payload", self::getSecret(), true));
        return "$header.$payload.$sig";
    }

    /**
     * Decodifica e valida um token JWT.
     *
     * @throws RuntimeException em caso de token inválido ou expirado
     */
    public static function decode(string $token): array
    {
        $parts = explode('.', $token);
        if (count($parts) !== 3) {
            throw new RuntimeException('Invalid token format');
        }

        [$headerB64, $payloadB64, $sigB64] = $parts;

        // Verifica assinatura
        $expected = self::base64url(hash_hmac('sha256', "$headerB64.$payloadB64", self::getSecret(), true));
        if (!hash_equals($expected, $sigB64)) {
            throw new RuntimeException('Invalid token signature');
        }

        $payload = json_decode(self::base64urlDecode($payloadB64), true);
        if (!$payload) {
            throw new RuntimeException('Invalid token payload');
        }

        // Verifica expiração
        if (isset($payload['exp']) && $payload['exp'] < time()) {
            throw new RuntimeException('Token has expired');
        }

        return $payload;
    }

    /**
     * Extrai o token do header Authorization.
     */
    public static function fromRequest(): ?string
    {
        // Tenta as fontes mais comuns onde o header pode aparecer em diferentes SAPI/servidores
        $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';

        // apache_request_headers / getallheaders podem expor o header em alguns ambientes
        if (empty($header)) {
            if (function_exists('apache_request_headers')) {
                $h = apache_request_headers();
                if (!empty($h['Authorization'])) $header = $h['Authorization'];
                if (!empty($h['authorization'])) $header = $h['authorization'];
            }
        }

        if (empty($header) && function_exists('getallheaders')) {
            $h = getallheaders();
            if (!empty($h['Authorization'])) $header = $h['Authorization'];
            if (!empty($h['authorization'])) $header = $h['authorization'];
        }

        if (preg_match('/Bearer\s+(.+)/i', $header, $m)) {
            return $m[1];
        }

        return null;
    }

    /** Codificação Base64 URL-safe */
    private static function base64url(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    /** Decodificação Base64 URL-safe */
    private static function base64urlDecode(string $data): string
    {
        return base64_decode(strtr($data, '-_', '+/'));
    }
}
