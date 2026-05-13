<?php
/**
 * TWENDA KUMOSI - Paginador
 * helpers/Paginator.php
 */

class Paginator
{
    /**
     * Retorna offset e limit a partir dos query params.
     *
     * @return array{page: int, per_page: int, offset: int}
     */
    public static function parse(): array
    {
        $cfg      = require __DIR__ . '/../config/app.php';
        $page     = max(1, (int)($_GET['page'] ?? 1));
        $perPage  = min(
            (int)($_GET['per_page'] ?? $cfg['pagination']['per_page']),
            $cfg['pagination']['max_per_page']
        );

        return [
            'page'     => $page,
            'per_page' => $perPage,
            'offset'   => ($page - 1) * $perPage,
        ];
    }

    /**
     * Monta o objeto `meta` para a resposta paginada.
     */
    public static function meta(int $total, int $page, int $perPage): array
    {
        $lastPage = max(1, (int)ceil($total / $perPage));
        return [
            'total'       => $total,
            'per_page'    => $perPage,
            'current_page'=> $page,
            'last_page'   => $lastPage,
            'from'        => $total > 0 ? ($page - 1) * $perPage + 1 : 0,
            'to'          => min($page * $perPage, $total),
        ];
    }
}
