<?php
/**
 * TWENDA KUMOSI - Servico de Email
 *
 * Usa PHPMailer quando vendor/autoload.php existir. Se Composer/PHPMailer
 * nao estiver instalado, usa um cliente SMTP simples interno.
 */

if (file_exists(__DIR__ . '/../vendor/autoload.php')) {
    require_once __DIR__ . '/../vendor/autoload.php';
}

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception as MailException;

class MailService
{
    private array $cfg;

    public function __construct()
    {
        $this->cfg = require __DIR__ . '/../config/mail.php';
    }

    public function sendWelcomeEmail(array $user): void
    {
        $html = $this->renderTemplate('welcome', [
            'name' => $user['name'],
            'role' => $user['role'],
        ]);

        $this->send($user['email'], $user['name'], __('mail.welcome_subject'), $html);
    }

    public function sendPasswordResetEmail(array $user, string $plainToken): void
    {
        $link = rtrim($this->cfg['frontend_url'], '/') . '/auth/reset-password?token=' . urlencode($plainToken);

        $html = $this->renderTemplate('reset-password', [
            'name'   => $user['name'],
            'link'   => $link,
            'expiry' => '2 horas',
        ]);

        $this->send($user['email'], $user['name'], __('mail.reset_subject'), $html);
    }

    public function sendVerificationEmail(array $user, string $plainToken): void
    {
        $link = rtrim($this->cfg['frontend_url'], '/') . '/auth/confirm-email?token=' . urlencode($plainToken);

        $html = $this->renderTemplate('verify-email', [
            'name'   => $user['name'],
            'link'   => $link,
            'expiry' => '24 horas',
        ]);

        $this->send($user['email'], $user['name'], __('mail.verify_subject'), $html);
    }

    public function sendBookingNotification(array $driver, array $passenger, array $trip, array $booking): void
    {
        $html = $this->renderTemplate('booking-notification', [
            'driver_name'    => $driver['name'],
            'passenger_name' => $passenger['name'],
            'origin'         => $trip['origin_address'] ?? $trip['origin'] ?? '',
            'destination'    => $trip['dest_address'] ?? $trip['destination'] ?? '',
            'date'           => $trip['departure_date'] ?? '',
            'time'           => $trip['departure_time'] ?? '',
            'seats'          => $booking['seats_booked'] ?? $booking['seats'] ?? '',
            'price'          => number_format((float)($booking['total_price'] ?? 0), 2),
        ]);

        $this->send($driver['email'], $driver['name'], __('mail.booking_subject'), $html);
    }

    public function sendBookingAccepted(array $passenger, array $trip): void
    {
        $html = $this->renderTemplate('booking-accepted', [
            'passenger_name' => $passenger['name'],
            'origin'         => $trip['origin_address'] ?? $trip['origin'] ?? '',
            'destination'    => $trip['dest_address'] ?? $trip['destination'] ?? '',
            'date'           => $trip['departure_date'] ?? '',
            'time'           => $trip['departure_time'] ?? '',
        ]);

        $this->send($passenger['email'], $passenger['name'], __('mail.booking_accepted_subject'), $html);
    }

    private function send(string $toEmail, string $toName, string $subject, string $html): void
    {
        if (empty($this->cfg['username']) || empty($this->cfg['password'])) {
            Logger::warn("SMTP nao configurado. Email para $toEmail nao enviado.");
            $this->logDevelopmentEmail($toEmail, $subject, $html);
            return;
        }

        if (class_exists('PHPMailer\PHPMailer\PHPMailer')) {
            $this->sendWithPhpMailer($toEmail, $toName, $subject, $html);
            return;
        }

        $this->sendWithSmtp($toEmail, $toName, $subject, $html);
    }

    private function sendWithPhpMailer(string $toEmail, string $toName, string $subject, string $html): void
    {
        try {
            $mail = new PHPMailer(true);
            $mail->isSMTP();
            $mail->Host       = $this->cfg['host'];
            $mail->SMTPAuth   = true;
            $mail->Username   = $this->cfg['username'];
            $mail->Password   = $this->cfg['password'];
            $mail->SMTPSecure = $this->cfg['encryption'] === 'ssl'
                ? PHPMailer::ENCRYPTION_SMTPS
                : PHPMailer::ENCRYPTION_STARTTLS;
            $mail->Port       = (int)$this->cfg['port'];
            $mail->CharSet    = 'UTF-8';

            $mail->setFrom($this->cfg['from_address'], $this->cfg['from_name']);
            $mail->addReplyTo($this->cfg['reply_to'], $this->cfg['from_name']);
            $mail->addAddress($toEmail, $toName);

            $mail->isHTML(true);
            $mail->Subject = $subject;
            $mail->Body    = $html;
            $mail->AltBody = strip_tags($html);

            $mail->send();
            Logger::info("Email enviado para $toEmail: $subject");
        } catch (MailException $e) {
            Logger::error("Falha ao enviar email para $toEmail: " . $e->getMessage());
            $this->logDevelopmentEmail($toEmail, $subject, $html);
        }
    }

    private function sendWithSmtp(string $toEmail, string $toName, string $subject, string $html): void
    {
        $host = $this->cfg['host'];
        $port = (int)$this->cfg['port'];
        $transport = $this->cfg['encryption'] === 'ssl' ? "ssl://$host" : $host;
        $socket = @fsockopen($transport, $port, $errno, $errstr, 20);

        if (!$socket) {
            Logger::error("Falha SMTP ao conectar em $host:$port - $errstr ($errno)");
            $this->logDevelopmentEmail($toEmail, $subject, $html);
            return;
        }

        stream_set_timeout($socket, 20);

        try {
            $this->smtpExpect($socket, [220]);
            $serverName = $_SERVER['SERVER_NAME'] ?? 'localhost';
            $this->smtpCommand($socket, "EHLO $serverName", [250]);

            if ($this->cfg['encryption'] === 'tls') {
                $this->smtpCommand($socket, 'STARTTLS', [220]);
                if (!stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                    throw new RuntimeException('Nao foi possivel ativar TLS no SMTP.');
                }
                $this->smtpCommand($socket, "EHLO $serverName", [250]);
            }

            $this->smtpCommand($socket, 'AUTH LOGIN', [334]);
            $this->smtpCommand($socket, base64_encode($this->cfg['username']), [334]);
            $this->smtpCommand($socket, base64_encode($this->cfg['password']), [235]);
            $this->smtpCommand($socket, 'MAIL FROM:<' . $this->cfg['from_address'] . '>', [250]);
            $this->smtpCommand($socket, 'RCPT TO:<' . $toEmail . '>', [250, 251]);
            $this->smtpCommand($socket, 'DATA', [354]);

            $headers = [
                'Date: ' . date(DATE_RFC2822),
                'From: ' . $this->formatAddress($this->cfg['from_name'], $this->cfg['from_address']),
                'Reply-To: ' . $this->formatAddress($this->cfg['from_name'], $this->cfg['reply_to']),
                'To: ' . $this->formatAddress($toName, $toEmail),
                'Subject: ' . $this->encodeHeader($subject),
                'MIME-Version: 1.0',
                'Content-Type: text/html; charset=UTF-8',
                'Content-Transfer-Encoding: 8bit',
            ];

            $message = implode("\r\n", $headers) . "\r\n\r\n" . $html;
            $message = preg_replace("/\r?\n\./", "\r\n..", $message);

            fwrite($socket, $message . "\r\n.\r\n");
            $this->smtpExpect($socket, [250]);
            $this->smtpCommand($socket, 'QUIT', [221]);
            Logger::info("Email enviado para $toEmail: $subject");
        } catch (Throwable $e) {
            Logger::error("Falha ao enviar email para $toEmail: " . $e->getMessage());
            $this->logDevelopmentEmail($toEmail, $subject, $html);
        } finally {
            fclose($socket);
        }
    }

    private function smtpCommand($socket, string $command, array $expected): string
    {
        fwrite($socket, $command . "\r\n");
        return $this->smtpExpect($socket, $expected);
    }

    private function smtpExpect($socket, array $expected): string
    {
        $response = '';
        while (($line = fgets($socket, 515)) !== false) {
            $response .= $line;
            if (preg_match('/^\d{3}\s/', $line)) {
                break;
            }
        }

        $code = (int)substr($response, 0, 3);
        if (!in_array($code, $expected, true)) {
            throw new RuntimeException('Resposta SMTP inesperada: ' . trim($response));
        }

        return $response;
    }

    private function encodeHeader(string $value): string
    {
        return '=?UTF-8?B?' . base64_encode($value) . '?=';
    }

    private function formatAddress(string $name, string $email): string
    {
        return $this->encodeHeader($name) . " <$email>";
    }

    private function logDevelopmentEmail(string $toEmail, string $subject, string $html): void
    {
        Logger::info("MAIL SIMULADO -> Para: $toEmail | Assunto: $subject");
        if (preg_match('/href=[\'"]([^\'"]+)/', $html, $m)) {
            Logger::info('LINK DE CONFIRMACAO -> ' . html_entity_decode($m[1], ENT_QUOTES));
        }
    }

    private function renderTemplate(string $template, array $vars): string
    {
        $file = __DIR__ . "/../templates/email/$template.php";

        if (!file_exists($file)) {
            return $this->fallbackTemplate($template, $vars);
        }

        extract($vars, EXTR_SKIP);
        ob_start();
        include $file;
        return ob_get_clean();
    }

    private function fallbackTemplate(string $template, array $vars): string
    {
        $appName = 'Twenda Kumosi';
        $name = htmlspecialchars($vars['name'] ?? 'Utilizador', ENT_QUOTES);

        $body = match ($template) {
            'welcome' => "
                <h2 style='color:#111827'>Bem-vindo ao $appName!</h2>
                <p>Ola <strong>$name</strong>,</p>
                <p>A sua conta foi verificada com sucesso. Ja pode fazer login e comecar a usar a plataforma.</p>
            ",
            'reset-password' => "
                <h2 style='color:#111827'>Recuperacao de senha</h2>
                <p>Ola <strong>$name</strong>,</p>
                <p>Recebemos um pedido para redefinir a sua senha. Clique no botao abaixo:</p>
                <p><a href='{$vars['link']}' style='background:#FFD500;color:#111;padding:12px 24px;border-radius:6px;text-decoration:none;display:inline-block;font-weight:700'>Redefinir senha</a></p>
                <p style='color:#6b7280'>Este link expira em {$vars['expiry']}. Se nao solicitou isto, ignore este email.</p>
            ",
            'verify-email' => "
                <h2 style='color:#111827'>Confirme o seu email</h2>
                <p>Ola <strong>$name</strong>,</p>
                <p>Obrigado por criar conta no $appName. Clique no botao abaixo para confirmar o seu email:</p>
                <p><a href='{$vars['link']}' style='background:#FFD500;color:#111;padding:12px 24px;border-radius:6px;text-decoration:none;display:inline-block;font-weight:700'>Confirmar email</a></p>
                <p style='color:#6b7280'>Este link expira em {$vars['expiry']}. Se nao criou esta conta, ignore este email.</p>
            ",
            'booking-notification' => "
                <h2 style='color:#111827'>Nova reserva recebida</h2>
                <p>Ola <strong>{$vars['driver_name']}</strong>,</p>
                <p><strong>{$vars['passenger_name']}</strong> reservou {$vars['seats']} vaga(s) na sua viagem.</p>
            ",
            'booking-accepted' => "
                <h2 style='color:#111827'>Reserva aceite</h2>
                <p>Ola <strong>{$vars['passenger_name']}</strong>,</p>
                <p>A sua reserva foi aceite pelo motorista.</p>
            ",
            default => "<p>Notificacao de <strong>$appName</strong></p>",
        };

        return "
        <!DOCTYPE html>
        <html lang='pt'>
        <head><meta charset='UTF-8'><meta name='viewport' content='width=device-width,initial-scale=1'></head>
        <body style='margin:0;padding:0;background:#f3f4f6;font-family:Arial,sans-serif'>
          <table width='100%' cellpadding='0' cellspacing='0'>
            <tr><td align='center' style='padding:40px 20px'>
              <table width='600' cellpadding='0' cellspacing='0' style='background:#fff;border-radius:12px;overflow:hidden'>
                <tr><td style='background:#111827;padding:28px;text-align:center'>
                  <h1 style='color:#FFD500;margin:0;font-size:24px'>$appName</h1>
                </td></tr>
                <tr><td style='padding:32px;color:#374151;font-size:15px;line-height:1.6'>$body</td></tr>
                <tr><td style='background:#f9fafb;padding:20px;text-align:center;color:#9ca3af;font-size:13px;border-top:1px solid #e5e7eb'>
                  <p style='margin:0'>© " . date('Y') . " $appName · Angola</p>
                  <p style='margin:4px 0 0'>Este e um email automatico. Nao responda a este email.</p>
                </td></tr>
              </table>
            </td></tr>
          </table>
        </body></html>";
    }
}
