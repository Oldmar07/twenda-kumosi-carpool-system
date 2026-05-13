<?php
/**
 * TWENDA KUMOSI - Sanitizador
 * helpers/Sanitizer.php
 */

class Sanitizer
{
    /**
     * Sanitiza uma string contra XSS.
     */
    public static function string(mixed $value): string
    {
        return htmlspecialchars(strip_tags(trim((string)$value)), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    }

    /**
     * Sanitiza um email.
     */
    public static function email(mixed $value): string
    {
        return strtolower(trim(filter_var((string)$value, FILTER_SANITIZE_EMAIL)));
    }

    /**
     * Sanitiza para uso em nomes de arquivo.
     */
    public static function filename(string $name): string
    {
        $name = preg_replace('/[^a-zA-Z0-9_\-\.]/', '_', $name);
        return preg_replace('/_+/', '_', $name);
    }

    /**
     * Lê e sanitiza o corpo JSON da requisição.
     *
     * @return array<string, mixed>
     */
    public static function requestBody(): array
    {
        $raw = file_get_contents('php://input');
        if (empty($raw)) return [];

        $data = json_decode($raw, true);
        return is_array($data) ? $data : [];
    }

    /**
     * Sanitiza um array inteiro de strings.
     */
    public static function array(array $data): array
    {
        $clean = [];
        foreach ($data as $key => $value) {
            $clean[$key] = is_string($value) ? self::string($value) : $value;
        }
        return $clean;
    }

    /**
     * Remove tags HTML e limpa um texto para uso em emails.
     */
    public static function forEmail(string $text): string
    {
        return htmlspecialchars(strip_tags($text), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    }
}
