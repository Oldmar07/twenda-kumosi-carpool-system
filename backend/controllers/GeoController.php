<?php
/**
 * TWENDA KUMOSI - Controller de Geolocalização
 * controllers/GeoController.php
 */

class GeoController
{
    private GeoService $geo;

    public function __construct()
    {
        $this->geo = new GeoService();
    }

    // ── GET /geo/search?q=Luanda&limit=5 ─────────────────────
    public function search(): void
    {
        $query = Sanitizer::string($_GET['q'] ?? '');
        $limit = min((int)($_GET['limit'] ?? 5), 10);

        if (strlen($query) < 2) {
            Response::badRequest('A pesquisa deve ter pelo menos 2 caracteres.');
        }

        $results = $this->geo->search($query, $limit);
        Response::ok($results);
    }

    // ── GET /geo/reverse?lat=-8.84&lng=13.23 ─────────────────
    public function reverse(): void
    {
        $lat = (float)($_GET['lat'] ?? 0);
        $lng = (float)($_GET['lng'] ?? 0);

        if ($lat === 0.0 && $lng === 0.0) {
            Response::badRequest('Parâmetros lat e lng são obrigatórios.');
        }

        $result = $this->geo->reverseGeocode($lat, $lng);
        if (!$result) Response::badRequest(__('errors.geo_error'));

        Response::ok($result);
    }

    // ── GET /geo/route?olat=&olng=&dlat=&dlng= ───────────────
    public function route(): void
    {
        $originLat = (float)($_GET['olat'] ?? 0);
        $originLng = (float)($_GET['olng'] ?? 0);
        $destLat   = (float)($_GET['dlat'] ?? 0);
        $destLng   = (float)($_GET['dlng'] ?? 0);

        if (!$originLat || !$originLng || !$destLat || !$destLng) {
            Response::badRequest('Parâmetros olat, olng, dlat, dlng são obrigatórios.');
        }

        $route = $this->geo->getRoute($originLat, $originLng, $destLat, $destLng);
        Response::ok($route);
    }
}
