<?php
/**
 * TWENDA KUMOSI - Serviço de Autenticação
 * services/AuthService.php
 */

class AuthService
{
    private UserRepository $users;

    public function __construct(UserRepository $users)
    {
        $this->users = $users;
    }

    // ── Registo ───────────────────────────────────────────────
    public function register(array $data): array
    {
        $data['email'] = Sanitizer::email($data['email']);
        $data['phone'] = isset($data['phone']) ? preg_replace('/\s+/', '', trim((string)$data['phone'])) : null;

        if ($this->users->emailExists($data['email'])) {
            Response::badRequest(__('auth.email_already_taken'));
        }
        if (!empty($data['phone']) && $this->users->phoneExists($data['phone'])) {
            Response::badRequest('Este telefone já está associado a outra conta.');
        }

        if (empty($data['date_of_birth']) || !$this->isAdult($data['date_of_birth'])) {
            Response::badRequest('Apenas utilizadores maiores de 18 anos podem criar conta.');
        }
        if (empty($data['terms_accepted'])) {
            Response::badRequest('É necessário aceitar os termos da plataforma.');
        }

        $verificationToken = bin2hex(random_bytes(32));
        $mailCfg = require __DIR__ . '/../config/mail.php';

        try {
            $userId = $this->users->create([
                'uuid'                       => UuidHelper::generate(),
                'name'                       => $data['name'],
                'email'                      => $data['email'],
                'phone'                      => $data['phone'] ?? null,
                'password_hash'              => password_hash($data['password'], PASSWORD_BCRYPT, ['cost' => 12]),
                'role'                       => $data['role'],
                'date_of_birth'              => $data['date_of_birth'],
                'language'                   => $data['language'] ?? 'pt',
                'terms_accepted_at'          => !empty($data['terms_accepted']) ? date('Y-m-d H:i:s') : null,
                'email_verified'             => 0,
                'email_verified_at'          => null,
                'email_verification_token'   => hash('sha256', $verificationToken),
                'verification_expires_at'    => date('Y-m-d H:i:s', time() + (int)$mailCfg['verification_ttl']),
            ]);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                $message = str_contains($e->getMessage(), 'phone')
                    ? 'Este telefone ja esta associado a outra conta.'
                    : __('auth.email_already_taken');
                Response::badRequest($message);
            }
            throw $e;
        }

        $email = strtolower($data['email']);
        $user = [
            'id' => $userId,
            'name' => $data['name'],
            'email' => $email,
            'role' => $data['role'],
        ];

        (new MailService())->sendVerificationEmail($user, $verificationToken);

        return ['id' => $userId, 'email' => $email];
    }

    private function isAdult(string $birthDate): bool
    {
        $date = DateTime::createFromFormat('Y-m-d', $birthDate);
        if (!$date || $date->format('Y-m-d') !== $birthDate) {
            return false;
        }

        return $date->diff(new DateTime('today'))->y >= 18;
    }

    // ── Login ─────────────────────────────────────────────────
    public function login(string $email, string $password): array
    {
        $user = $this->users->findByEmail($email);

        if (!$user || !password_verify($password, $user['password_hash'])) {
            Response::unauthorized(__('auth.invalid_credentials'));
        }

        if ($user['is_blocked']) {
            Response::forbidden(__('auth.account_blocked'));
        }

        if (empty($user['email_verified'])) {
            Response::forbidden(__('auth.email_not_verified'));
        }

        // Gera tokens
        $tokenPayload = ['sub' => $user['id'], 'role' => $user['role'], 'email' => $user['email']];
        $accessToken  = JWT::generateAccessToken($tokenPayload);
        $refreshToken = JWT::generateRefreshToken($tokenPayload);

        $cfg = require __DIR__ . '/../config/app.php';
        $refreshExp = date('Y-m-d H:i:s', time() + $cfg['jwt']['refresh_ttl']);

        // Salva refresh token e atualiza last_login
        $this->users->update($user['id'], [
            'refresh_token'            => hash('sha256', $refreshToken),
            'refresh_token_expires_at' => $refreshExp,
            'last_login_at'            => date('Y-m-d H:i:s'),
            'last_seen_at'             => date('Y-m-d H:i:s'),
        ]);

        return [
            'access_token'  => $accessToken,
            'refresh_token' => $refreshToken,
            'token_type'    => 'Bearer',
            'expires_in'    => $cfg['jwt']['access_ttl'],
            'user'          => $this->publicUser($user),
        ];
    }

    // ── Logout ────────────────────────────────────────────────
    public function logout(int $userId): void
    {
        $this->users->update($userId, [
            'refresh_token'            => null,
            'refresh_token_expires_at' => null,
            'last_seen_at'             => null,
        ]);
    }

    // ── Refresh Token ─────────────────────────────────────────
    public function refreshToken(string $refreshToken): array
    {
        try {
            $payload = JWT::decode($refreshToken);
        } catch (RuntimeException $e) {
            Response::unauthorized(__('auth.refresh_invalid'));
        }

        if (($payload['type'] ?? '') !== 'refresh') {
            Response::unauthorized(__('auth.refresh_invalid'));
        }

        $user = $this->users->findFullById((int)$payload['sub']);
        if (!$user) Response::unauthorized(__('auth.refresh_invalid'));

        // Verifica hash do refresh token
        if ($user['refresh_token'] !== hash('sha256', $refreshToken)) {
            Response::unauthorized(__('auth.refresh_invalid'));
        }

        if ($user['refresh_token_expires_at'] < date('Y-m-d H:i:s')) {
            Response::unauthorized(__('auth.refresh_invalid'));
        }

        $cfg = require __DIR__ . '/../config/app.php';
        $tokenPayload = ['sub' => $user['id'], 'role' => $user['role'], 'email' => $user['email']];
        $newAccess    = JWT::generateAccessToken($tokenPayload);
        $newRefresh   = JWT::generateRefreshToken($tokenPayload);

        $this->users->update($user['id'], [
            'refresh_token'            => hash('sha256', $newRefresh),
            'refresh_token_expires_at' => date('Y-m-d H:i:s', time() + $cfg['jwt']['refresh_ttl']),
        ]);

        return [
            'access_token'  => $newAccess,
            'refresh_token' => $newRefresh,
            'token_type'    => 'Bearer',
            'expires_in'    => $cfg['jwt']['access_ttl'],
        ];
    }

    // ── Esqueci a senha ───────────────────────────────────────
    public function forgotPassword(string $email): void
    {
        $user = $this->users->findByEmail($email);
        if (!$user) return; // Silencioso por segurança

        $token   = bin2hex(random_bytes(32));
        $mailCfg = require __DIR__ . '/../config/mail.php';
        $expires = date('Y-m-d H:i:s', time() + (int)$mailCfg['reset_ttl']);

        $this->users->update($user['id'], [
            'password_reset_token'      => hash('sha256', $token),
            'password_reset_expires_at' => $expires,
        ]);

        $mailService = new MailService();
        $mailService->sendPasswordResetEmail($user, $token);
    }

    // ── Redefinir senha ───────────────────────────────────────
    public function resetPassword(string $token, string $newPassword): void
    {
        $hashed = hash('sha256', $token);
        $user   = $this->users->findByPasswordResetToken($hashed);

        if (!$user) {
            Response::badRequest(__('auth.token_invalid'));
        }

        if ($user['password_reset_expires_at'] < date('Y-m-d H:i:s')) {
            Response::badRequest(__('auth.token_invalid'));
        }

        $this->users->update($user['id'], [
            'password_hash'             => password_hash($newPassword, PASSWORD_BCRYPT, ['cost' => 12]),
            'password_reset_token'      => null,
            'password_reset_expires_at' => null,
            'refresh_token'             => null, // Invalida sessões ativas
        ]);
    }

    /** Remove campos sensíveis do utilizador para resposta pública */
    public function verifyEmail(string $token): void
    {
        $hashed = hash('sha256', $token);
        $user = $this->users->findByVerificationToken($hashed);

        if (!$user) {
            Response::badRequest(__('auth.token_invalid'));
        }

        if (!empty($user['email_verified'])) {
            Response::badRequest(__('auth.email_already_verified'));
        }

        if (($user['verification_expires_at'] ?? '') < date('Y-m-d H:i:s')) {
            Response::gone(__('auth.token_invalid'));
        }

        $this->users->update((int)$user['id'], [
            'email_verified' => 1,
            'email_verified_at' => date('Y-m-d H:i:s'),
            'email_verification_token' => null,
            'verification_expires_at' => null,
        ]);
    }

    public function resendVerification(string $email): void
    {
        $user = $this->users->findByEmail($email);
        if (!$user || !empty($user['email_verified'])) {
            return;
        }

        $token = bin2hex(random_bytes(32));
        $mailCfg = require __DIR__ . '/../config/mail.php';

        $this->users->update((int)$user['id'], [
            'email_verification_token' => hash('sha256', $token),
            'verification_expires_at' => date('Y-m-d H:i:s', time() + (int)$mailCfg['verification_ttl']),
        ]);

        (new MailService())->sendVerificationEmail($user, $token);
    }

    private function publicUser(array $user): array
    {
        $remove = ['password_hash', 'refresh_token', 'refresh_token_expires_at',
                   'password_reset_token', 'password_reset_expires_at',
                   'email_verification_token', 'verification_expires_at'];
        foreach ($remove as $key) unset($user[$key]);
        return $user;
    }
}
