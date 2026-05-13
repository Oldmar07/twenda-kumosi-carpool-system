<?php
/**
 * TWENDA KUMOSI - Controller de Relatórios
 * controllers/ReportController.php
 *
 * Exportação de relatórios em CSV e PDF (sem dependências externas).
 */

class ReportController
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    // ── GET /reports/csv?type=trips|users|bookings ────────────
    public function exportCsv(): void
    {
        $type    = Sanitizer::string($_GET['type'] ?? 'trips');
        $from    = Sanitizer::string($_GET['from'] ?? date('Y-m-01'));
        $to      = Sanitizer::string($_GET['to']   ?? date('Y-m-d'));

        [$headers, $rows, $filename] = match ($type) {
            'users'    => $this->usersData($from, $to),
            'bookings' => $this->bookingsData($from, $to),
            default    => $this->tripsData($from, $to),
        };

        // Envia headers HTTP para download
        header('Content-Type: text/csv; charset=UTF-8');
        header('Content-Disposition: attachment; filename="' . $filename . '.csv"');
        header('Cache-Control: no-cache, no-store, must-revalidate');

        $out = fopen('php://output', 'w');
        fprintf($out, chr(0xEF) . chr(0xBB) . chr(0xBF)); // BOM para UTF-8 no Excel
        fputcsv($out, $headers, ';');
        foreach ($rows as $row) fputcsv($out, $row, ';');
        fclose($out);
        exit;
    }

    // ── GET /reports/pdf?type=trips|users|bookings ────────────
    public function exportPdf(): void
    {
        $type = Sanitizer::string($_GET['type'] ?? 'trips');
        $from = Sanitizer::string($_GET['from'] ?? date('Y-m-01'));
        $to   = Sanitizer::string($_GET['to']   ?? date('Y-m-d'));

        [$headers, $rows, $filename] = match ($type) {
            'users'    => $this->usersData($from, $to),
            'bookings' => $this->bookingsData($from, $to),
            default    => $this->tripsData($from, $to),
        };

        $title = match ($type) {
            'users'    => 'Relatório de Utilizadores',
            'bookings' => 'Relatório de Reservas',
            default    => 'Relatório de Viagens',
        };

        $html = $this->buildPdfHtml($title, $headers, $rows, $from, $to);

        // Usa HTML → PDF via output direto (sem wkhtmltopdf)
        // Para produção, instale: composer require dompdf/dompdf
        if (class_exists('Dompdf\Dompdf')) {
            $dompdf = new \Dompdf\Dompdf(['isHtml5ParserEnabled' => true, 'isRemoteEnabled' => false]);
            $dompdf->loadHtml($html);
            $dompdf->setPaper('A4', 'landscape');
            $dompdf->render();
            $dompdf->stream($filename . '.pdf', ['Attachment' => true]);
            exit;
        }

        // Fallback: entrega HTML formatado para impressão
        header('Content-Type: text/html; charset=UTF-8');
        header('Content-Disposition: inline; filename="' . $filename . '.html"');
        echo $html;
        exit;
    }

    // ── Dados de viagens ──────────────────────────────────────
    private function tripsData(string $from, string $to): array
    {
        $stmt = $this->db->prepare("
            SELECT t.uuid, u.name AS driver, t.origin_city, t.dest_city,
                   t.departure_date, t.departure_time, t.price_per_seat,
                   t.total_seats, t.available_seats, t.distance_km, t.status,
                   COUNT(b.id) AS bookings_count
            FROM trips t
            JOIN users u ON u.id = t.driver_id
            LEFT JOIN bookings b ON b.trip_id = t.id AND b.status = 'accepted'
            WHERE t.departure_date BETWEEN ? AND ? AND t.deleted_at IS NULL
            GROUP BY t.id ORDER BY t.departure_date DESC
        ");
        $stmt->execute([$from, $to]);
        $data = $stmt->fetchAll();

        $headers = ['UUID', 'Motorista', 'Origem', 'Destino', 'Data', 'Hora',
                    'Preço/Vaga', 'Vagas Total', 'Vagas Disponíveis', 'Distância (km)', 'Status', 'Reservas'];
        $rows = array_map(fn($r) => array_values($r), $data);
        $filename = 'viagens_' . date('Ymd_His');

        return [$headers, $rows, $filename];
    }

    // ── Dados de utilizadores ─────────────────────────────────
    private function usersData(string $from, string $to): array
    {
        $stmt = $this->db->prepare("
            SELECT uuid, name, email, phone, role,
                   IF(email_verified,'Sim','Não') AS email_verificado,
                   IF(is_blocked,'Sim','Não') AS bloqueado,
                   total_trips, average_rating, created_at
            FROM users
            WHERE created_at BETWEEN ? AND ? AND deleted_at IS NULL
            ORDER BY created_at DESC
        ");
        $stmt->execute([$from . ' 00:00:00', $to . ' 23:59:59']);
        $data = $stmt->fetchAll();

        $headers = ['UUID', 'Nome', 'Email', 'Telemóvel', 'Papel',
                    'Email Verificado', 'Bloqueado', 'Total Viagens', 'Avaliação Média', 'Registado em'];
        $rows = array_map(fn($r) => array_values($r), $data);
        $filename = 'utilizadores_' . date('Ymd_His');

        return [$headers, $rows, $filename];
    }

    // ── Dados de reservas ─────────────────────────────────────
    private function bookingsData(string $from, string $to): array
    {
        $stmt = $this->db->prepare("
            SELECT b.uuid, p.name AS passageiro, d.name AS motorista,
                   t.origin_city, t.dest_city, t.departure_date,
                   b.seats_booked, b.total_price, b.status, b.created_at
            FROM bookings b
            JOIN trips t ON t.id = b.trip_id
            JOIN users p ON p.id = b.passenger_id
            JOIN users d ON d.id = t.driver_id
            WHERE b.created_at BETWEEN ? AND ?
            ORDER BY b.created_at DESC
        ");
        $stmt->execute([$from . ' 00:00:00', $to . ' 23:59:59']);
        $data = $stmt->fetchAll();

        $headers = ['UUID', 'Passageiro', 'Motorista', 'Origem', 'Destino',
                    'Data Viagem', 'Vagas', 'Preço Total', 'Status', 'Reservado em'];
        $rows = array_map(fn($r) => array_values($r), $data);
        $filename = 'reservas_' . date('Ymd_His');

        return [$headers, $rows, $filename];
    }

    // ── Gera HTML profissional para PDF ───────────────────────
    private function buildPdfHtml(string $title, array $headers, array $rows, string $from, string $to): string
    {
        $thCells = implode('', array_map(fn($h) => "<th>$h</th>", $headers));
        $trRows  = '';
        foreach ($rows as $i => $row) {
            $class = $i % 2 === 0 ? 'even' : 'odd';
            $tds   = implode('', array_map(fn($v) => '<td>' . htmlspecialchars((string)$v, ENT_QUOTES) . '</td>', $row));
            $trRows .= "<tr class='$class'>$tds</tr>";
        }
        $total   = count($rows);
        $genDate = date('d/m/Y H:i');

        return <<<HTML
        <!DOCTYPE html><html lang="pt"><head>
        <meta charset="UTF-8">
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: Arial, sans-serif; font-size: 11px; color: #1f2937; padding: 20px; }
          .header { display: flex; justify-content: space-between; align-items: center;
                    border-bottom: 2px solid #1a56db; padding-bottom: 12px; margin-bottom: 16px; }
          .logo { font-size: 18px; font-weight: bold; color: #1a56db; }
          .meta { font-size: 11px; color: #6b7280; text-align: right; }
          h1 { font-size: 16px; color: #1f2937; margin-bottom: 4px; }
          .badge { background: #dbeafe; color: #1e40af; padding: 2px 8px;
                   border-radius: 12px; font-size: 10px; font-weight: bold; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; }
          thead th { background: #1a56db; color: white; padding: 8px 6px;
                     text-align: left; font-size: 10px; font-weight: bold; }
          tr.even td { background: #f9fafb; }
          tr.odd  td { background: #ffffff; }
          td { padding: 6px; border-bottom: 1px solid #e5e7eb; font-size: 10px; }
          .footer { margin-top: 16px; text-align: center; color: #9ca3af; font-size: 10px; }
          @media print { body { padding: 0; } }
        </style>
        </head><body>
        <div class="header">
          <div>
            <div class="logo">🚗 Twenda Kumosi</div>
            <h1>$title</h1>
            <span class="badge">Período: $from → $to</span>
            <span class="badge" style="margin-left:4px">$total registos</span>
          </div>
          <div class="meta">Gerado em: $genDate<br>Sistema de Caronas · Angola</div>
        </div>
        <table>
          <thead><tr>$thCells</tr></thead>
          <tbody>$trRows</tbody>
        </table>
        <div class="footer">© {$this->year()} Twenda Kumosi · Relatório gerado automaticamente</div>
        </body></html>
        HTML;
    }

    private function year(): string { return date('Y'); }
}
