<?php
/**
 * TWENDA KUMOSI - Serviço de Geolocalização
 * services/GeoService.php
 *
 * Integra com OpenStreetMap / Nominatim para:
 *  - Geocodificação (endereço → coordenadas)
 *  - Geocodificação inversa (coordenadas → endereço)
 *  - Autocomplete de endereços
 *  - Cálculo de rotas via OSRM
 */

class GeoService
{
    private string $nominatimBase = 'https://nominatim.openstreetmap.org';
    private string $osrmBase      = 'https://router.project-osrm.org';
    private string $userAgent     = 'TwendaKumosi/1.0 (suporte@twenda.ao)';

    /**
     * Geocodifica um endereço → {lat, lng, display_name}.
     */
    public function geocode(string $address): ?array
    {
        $url = $this->nominatimBase . '/search?' . http_build_query([
            'q'              => $address,
            'format'         => 'json',
            'limit'          => 1,
            'addressdetails' => 1,
        ]);

        $result = $this->httpGet($url);
        if (!$result || empty($result[0])) return null;

        $place = $result[0];
        return [
            'lat'          => (float)$place['lat'],
            'lng'          => (float)$place['lon'],
            'display_name' => $place['display_name'],
        ];
    }

    /**
     * Geocodificação inversa: coordenadas → endereço.
     */
    public function reverseGeocode(float $lat, float $lng): ?array
    {
        $url = $this->nominatimBase . '/reverse?' . http_build_query([
            'lat'    => $lat,
            'lon'    => $lng,
            'format' => 'json',
        ]);

        $result = $this->httpGet($url);
        if (!$result || isset($result['error'])) return null;

        return [
            'display_name' => $result['display_name'],
            'address'      => $result['address'] ?? [],
            'lat'          => $lat,
            'lng'          => $lng,
        ];
    }

    /**
     * Autocomplete de endereços (pesquisa parcial).
     */
    public function search(string $query, int $limit = 5): array
    {
        $url = $this->nominatimBase . '/search?' . http_build_query([
            'q'              => $query,
            'format'         => 'json',
            'limit'          => min($limit, 10),
            'addressdetails' => 1,
            'countrycodes'   => 'ao', // Prioriza Angola
        ]);

        $result = $this->httpGet($url);
        if (!$result) return [];

        return array_map(fn($p) => [
            'display_name' => $p['display_name'],
            'lat'          => (float)$p['lat'],
            'lng'          => (float)$p['lon'],
            'type'         => $p['type'] ?? '',
            'address'      => $p['address'] ?? [],
        ], $result);
    }

    /**
     * Calcula rota entre dois pontos via OSRM.
     * Retorna distância (km) e duração estimada (minutos).
     */
    public function getRoute(float $originLat, float $originLng, float $destLat, float $destLng): ?array
    {
        $url = sprintf(
            '%s/route/v1/driving/%f,%f;%f,%f?overview=false',
            $this->osrmBase,
            $originLng, $originLat,  // OSRM usa lng,lat
            $destLng,   $destLat
        );

        $result = $this->httpGet($url);

        if (!$result || ($result['code'] ?? '') !== 'Ok' || empty($result['routes'][0])) {
            // Fallback: fórmula Haversine
            return $this->haversine($originLat, $originLng, $destLat, $destLng);
        }

        $route = $result['routes'][0];
        return [
            'distance_km'      => round($route['distance'] / 1000, 2),
            'duration_minutes' => (int)round($route['duration'] / 60),
        ];
    }

    /**
     * Fórmula Haversine para distância aproximada entre dois pontos.
     */
    public function haversine(float $lat1, float $lng1, float $lat2, float $lng2): array
    {
        $R    = 6371; // Raio da Terra em km
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);

        $a = sin($dLat / 2) ** 2
           + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;

        $c  = 2 * atan2(sqrt($a), sqrt(1 - $a));
        $km = $R * $c;

        return [
            'distance_km'      => round($km, 2),
            'duration_minutes' => (int)round($km * 1.2), // Estimativa: ~50km/h média
        ];
    }

    /**
     * HTTP GET com cURL e headers corretos para Nominatim.
     */
    private function httpGet(string $url): ?array
    {
        $ch = curl_init();
        curl_setopt_array($ch, [
            CURLOPT_URL            => $url,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 8,
            CURLOPT_USERAGENT      => $this->userAgent,
            CURLOPT_HTTPHEADER     => ['Accept: application/json'],
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_FOLLOWLOCATION => true,
        ]);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error    = curl_error($ch);
        curl_close($ch);

        if ($error) {
            Logger::warn("GeoService cURL error: $error | URL: $url");
            return null;
        }

        if ($httpCode !== 200) {
            Logger::warn("GeoService HTTP $httpCode | URL: $url");
            return null;
        }

        return json_decode($response, true);
    }
}
