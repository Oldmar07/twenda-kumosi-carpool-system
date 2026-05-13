<?php
/**
 * TWENDA KUMOSI - Controller de Utilizadores
 * controllers/UserController.php
 */

require_once __DIR__ . '/../repositories/UserRepository.php';
require_once __DIR__ . '/../services/UserService.php';

class UserController
{
    private UserService $userService;

    public function __construct()
    {
        $this->userService = new UserService(new UserRepository());
    }

    // ── GET /users/me ─────────────────────────────────────────
    public function me(): void
    {
        $user = AuthMiddleware::user();
        // Remove dados sensíveis
        $safe = $this->userService->publicProfile((int)$user['id']);
        Response::ok($safe);
    }

    // ── PUT /users/me ─────────────────────────────────────────
    public function updateMe(): void
    {
        $user = AuthMiddleware::user();
        $data = Sanitizer::requestBody();

        $validator = Validator::make($data, [
            'name'          => 'min:2|max:100',
            'phone'         => 'phone',
            'bio'           => 'max:500',
            'gender'        => 'in:male,female,other',
            'date_of_birth' => 'date',
            'language'      => 'in:pt,en',
            'theme'         => 'in:light,dark',
            'car_model'     => 'max:100',
            'car_plate'     => 'max:20',
            'car_color'     => 'max:50',
            'driver_license'=> 'max:50',
            'car_year'      => 'integer|min_val:1980|max_val:2030',
        ]);
        if ($validator->fails()) Response::unprocessable($validator->errors());

        $updated = $this->userService->updateProfile((int)$user['id'], $data);
        Response::ok($updated, __('users.profile_updated'));
    }

    // ── POST /users/me/avatar ─────────────────────────────────
    public function uploadAvatar(): void
    {
        $user = AuthMiddleware::user();

        if (!isset($_FILES['avatar'])) {
            Response::badRequest('Nenhum ficheiro enviado.');
        }

        $file    = $_FILES['avatar'];
        $appCfg  = require __DIR__ . '/../config/app.php';
        $uploadCfg = $appCfg['upload'];

        // Valida tamanho
        if ($file['size'] > $uploadCfg['max_size']) {
            Response::badRequest('O ficheiro excede o tamanho máximo de 5MB.');
        }

        // Valida tipo MIME real
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $mime  = finfo_file($finfo, $file['tmp_name']);
        finfo_close($finfo);

        if (!in_array($mime, $uploadCfg['allowed_types'], true)) {
            Response::badRequest(__('errors.invalid_upload') . ' Permitidos: JPG, PNG, WEBP.');
        }

        $ext      = match ($mime) {
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp',
            default      => 'jpg',
        };
        $filename = 'avatar_' . $user['id'] . '_' . time() . '.' . $ext;
        $avatarDir = rtrim($uploadCfg['path'], '/\\') . DIRECTORY_SEPARATOR . 'avatars' . DIRECTORY_SEPARATOR;
        if (!is_dir($avatarDir) && !mkdir($avatarDir, 0775, true) && !is_dir($avatarDir)) {
            Response::serverError(__('errors.upload_failed'));
        }
        $destPath = $avatarDir . $filename;

        if (!move_uploaded_file($file['tmp_name'], $destPath)) {
            Response::serverError(__('errors.upload_failed'));
        }

        // Remove avatar antigo
        if (!empty($user['avatar'])) {
            $old = $avatarDir . basename($user['avatar']);
            if (file_exists($old)) @unlink($old);
        }

        $repo    = new UserRepository();
        $avatarUrl = '/uploads/avatars/' . $filename;
        $repo->update((int)$user['id'], ['avatar' => $avatarUrl]);

        Response::ok(['avatar' => $avatarUrl], __('users.avatar_updated'));
    }

    // ── PUT /users/me/password ────────────────────────────────
    public function changePassword(): void
    {
        $user = AuthMiddleware::user();
        $data = Sanitizer::requestBody();

        $validator = Validator::make($data, [
            'current_password' => 'required',
            'password'         => 'required|min:8|max:72|confirmed',
        ]);
        if ($validator->fails()) Response::unprocessable($validator->errors());

        $this->userService->changePassword((int)$user['id'], $data['current_password'], $data['password']);
        Response::ok(null, __('auth.password_changed'));
    }

    // ── GET /users/{uuid} ─────────────────────────────────────
    public function show(string $uuid): void
    {
        $profile = $this->userService->publicProfileByUuid($uuid);
        if (!$profile) Response::notFound(__('users.not_found'));
        Response::ok($profile);
    }

    // ── GET /users (Admin) ────────────────────────────────────
    public function index(): void
    {
        RoleMiddleware::requireRole('admin');

        $filters = [
            'role'       => Sanitizer::string($_GET['role']   ?? ''),
            'search'     => Sanitizer::string($_GET['search'] ?? ''),
            'is_blocked' => isset($_GET['blocked']) ? (int)$_GET['blocked'] : null,
        ];
        $page   = Paginator::parse();
        $result = (new UserRepository())->paginate($filters, $page['per_page'], $page['offset']);
        Response::paginated($result['data'], Paginator::meta($result['total'], $page['page'], $page['per_page']));
    }

    // ── DELETE /users/me ──────────────────────────────────────
    public function deleteAccount(): void
    {
        $user = AuthMiddleware::user();
        $data = Sanitizer::requestBody();

        if (!password_verify($data['password'] ?? '', $user['password_hash'])) {
            Response::badRequest('Senha incorreta.');
        }

        (new UserRepository())->softDelete((int)$user['id']);
        Response::ok(null, __('users.deleted'));
    }
}
