<?php
/**
 * TWENDA KUMOSI - Controller de Autenticação
 * controllers/AuthController.php
 */

require_once __DIR__ . '/../repositories/UserRepository.php';
require_once __DIR__ . '/../services/AuthService.php';
require_once __DIR__ . '/../services/ActivityLogService.php';

class AuthController
{
    private AuthService $authService;

    public function __construct()
    {
        $this->authService = new AuthService(new UserRepository());
    }

    // ── POST /auth/register ───────────────────────────────────
    public function register(): void
    {
        RateLimitMiddleware::handle('register');

        $data = Sanitizer::requestBody();

        $validator = Validator::make($data, [
            'name'                  => 'required|min:2|max:100',
            'email'                 => 'required|email|max:180|no_temp_email',
            'password'              => 'required|min:8|max:72|confirmed',
            'role'                  => 'required|in:driver,passenger',
            'phone'                 => 'phone',
            'date_of_birth'         => 'required|date',
            'language'              => 'in:pt,en',
            'terms_accepted'        => 'required',
        ]);

        if ($validator->fails()) {
            Response::unprocessable($validator->errors());
        }

        $result = $this->authService->register($data);

        ActivityLogService::log('register', 'Novo utilizador registado: ' . $data['email']);

        Response::created($result, __('auth.register_success'));
    }

    // ── POST /auth/login ──────────────────────────────────────
    public function login(): void
    {
        RateLimitMiddleware::handle('login');

        $data = Sanitizer::requestBody();

        $validator = Validator::make($data, [
            'email'    => 'required|email',
            'password' => 'required',
        ]);

        if ($validator->fails()) {
            Response::unprocessable($validator->errors());
        }

        $result = $this->authService->login(
            Sanitizer::email($data['email']),
            $data['password']
        );

        RateLimitMiddleware::clear('login');
        ActivityLogService::log('login', 'Login: ' . $data['email']);

        Response::ok($result, __('auth.login_success'));
    }

    // ── POST /auth/logout ─────────────────────────────────────
    public function logout(): void
    {
        AuthMiddleware::handle();
        $user = AuthMiddleware::user();

        $this->authService->logout($user['id']);
        ActivityLogService::log('logout', 'Logout: ' . $user['email'], $user['id']);

        Response::ok(null, __('auth.logout_success'));
    }

    // ── POST /auth/refresh ────────────────────────────────────
    public function refresh(): void
    {
        $data = Sanitizer::requestBody();

        if (empty($data['refresh_token'])) {
            Response::badRequest('refresh_token é obrigatório.');
        }

        $result = $this->authService->refreshToken($data['refresh_token']);
        Response::ok($result, __('auth.refresh_success'));
    }

    // ── POST /auth/forgot-password ────────────────────────────
    public function forgotPassword(): void
    {
        RateLimitMiddleware::handle('email');

        $data = Sanitizer::requestBody();
        $validator = Validator::make($data, ['email' => 'required|email']);
        if ($validator->fails()) Response::unprocessable($validator->errors());

        $this->authService->forgotPassword(Sanitizer::email($data['email']));
        Response::ok(null, __('auth.password_reset_sent'));
    }

    // ── POST /auth/reset-password ─────────────────────────────
    public function resetPassword(): void
    {
        $data = Sanitizer::requestBody();

        $validator = Validator::make($data, [
            'token'    => 'required',
            'password' => 'required|min:8|max:72|confirmed',
        ]);
        if ($validator->fails()) Response::unprocessable($validator->errors());

        $this->authService->resetPassword($data['token'], $data['password']);
        Response::ok(null, __('auth.password_reset_success'));
    }

    public function verifyEmail(): void
    {
        $token = (string)($_GET['token'] ?? '');
        if ($token === '') {
            Response::badRequest(__('auth.token_invalid'));
        }

        $this->authService->verifyEmail($token);
        Response::ok(null, __('auth.email_verified_success'));
    }

    public function resendVerification(): void
    {
        RateLimitMiddleware::handle('email');

        $data = Sanitizer::requestBody();
        $validator = Validator::make($data, ['email' => 'required|email']);
        if ($validator->fails()) Response::unprocessable($validator->errors());

        $this->authService->resendVerification(Sanitizer::email($data['email']));
        Response::ok(null, __('auth.verification_sent'));
    }

}
