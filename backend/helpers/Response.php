<?php
/**
 * TWENDA KUMOSI - Helper de Respostas JSON
 * helpers/Response.php
 */

class Response
{
    /**
     * Envia uma resposta JSON padronizada.
     *
     * @param mixed $data    Payload da resposta
     * @param int   $status  Código HTTP
     * @param array $headers Headers adicionais
     */
    public static function json(mixed $data, int $status = 200, array $headers = []): void
    {
        http_response_code($status);
        foreach ($headers as $key => $value) {
            header("$key: $value");
        }
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    /** 200 OK */
    public static function ok(mixed $data = null, string $message = ''): void
    {
        $body = ['success' => true];
        if ($message) $body['message'] = $message;
        if ($data !== null) $body['data'] = $data;
        self::json($body, 200);
    }

    /** 201 Created */
    public static function created(mixed $data = null, string $message = ''): void
    {
        $body = ['success' => true];
        if ($message) $body['message'] = $message;
        if ($data !== null) $body['data'] = $data;
        self::json($body, 201);
    }

    /** 400 Bad Request */
    public static function badRequest(string $message, array $errors = []): void
    {
        $body = ['success' => false, 'error' => $message];
        if ($errors) $body['errors'] = $errors;
        self::json($body, 400);
    }

    /** 401 Unauthorized */
    public static function unauthorized(string $message = 'Unauthorized'): void
    {
        self::json(['success' => false, 'error' => $message], 401);
    }

    /** 403 Forbidden */
    public static function forbidden(string $message = 'Forbidden'): void
    {
        self::json(['success' => false, 'error' => $message], 403);
    }

    /** 404 Not Found */
    public static function notFound(string $message = 'Not found'): void
    {
        self::json(['success' => false, 'error' => $message], 404);
    }

    /** 410 Gone */
    public static function gone(string $message = 'Gone'): void
    {
        self::json(['success' => false, 'error' => $message], 410);
    }

    /** 422 Unprocessable Entity */
    public static function unprocessable(array $errors): void
    {
        self::json(['success' => false, 'error' => 'Validation failed', 'errors' => $errors], 422);
    }

    /** 429 Too Many Requests */
    public static function tooMany(string $message = 'Too many requests'): void
    {
        self::json(['success' => false, 'error' => $message], 429);
    }

    /** 500 Internal Server Error */
    public static function serverError(string $message = 'Internal server error'): void
    {
        self::json(['success' => false, 'error' => $message], 500);
    }

    /**
     * Resposta paginada padronizada.
     */
    public static function paginated(array $data, array $meta): void
    {
        self::json([
            'success' => true,
            'data'    => $data,
            'meta'    => $meta,
        ]);
    }
}
