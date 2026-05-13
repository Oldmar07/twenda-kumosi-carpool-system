<?php
/**
 * TWENDA KUMOSI - Serviço de Utilizadores
 * services/UserService.php
 */

class UserService
{
    private UserRepository $users;

    public function __construct(UserRepository $users)
    {
        $this->users = $users;
    }

    public function publicProfile(int $id): ?array
    {
        return $this->users->findById($id);
    }

    public function publicProfileByUuid(string $uuid): ?array
    {
        $user = $this->users->findByUuid($uuid);
        if (!$user) return null;

        // Remove campos privados de terceiros
        $hidden = ['email', 'phone', 'date_of_birth', 'language', 'theme',
                   'is_active', 'is_blocked', 'last_login_at'];
        foreach ($hidden as $h) unset($user[$h]);

        return $user;
    }

    public function updateProfile(int $id, array $data): array
    {
        if (!empty($data['phone'])) {
            $current = $this->users->findById($id);
            if (($current['phone'] ?? null) !== $data['phone'] && $this->users->phoneExists($data['phone'])) {
                Response::badRequest('Este telefone já está associado a outra conta.');
            }
        }

        $allowed = [
            'name', 'phone', 'bio', 'gender', 'date_of_birth',
            'language', 'theme',
            'car_model', 'car_plate', 'car_color', 'car_year', 'driver_license',
            'terms_accepted_at',
        ];
        if (!empty($data['terms_accepted']) && empty($data['terms_accepted_at'])) {
            $data['terms_accepted_at'] = date('Y-m-d H:i:s');
        }
        $fields = array_intersect_key($data, array_flip($allowed));
        $this->users->update($id, $fields);
        return $this->users->findById($id);
    }

    public function changePassword(int $id, string $currentPassword, string $newPassword): void
    {
        $user = $this->users->findByEmail(
            // Carrega com hash
            Database::getInstance()->prepare('SELECT email FROM users WHERE id = ?')
                ->execute([$id]) ? '' : ''
        );

        // Busca direto com hash
        $stmt = Database::getInstance()->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $full = $stmt->fetch();

        if (!$full || !password_verify($currentPassword, $full['password_hash'])) {
            Response::badRequest('A senha atual está incorreta.');
        }

        $this->users->update($id, [
            'password_hash' => password_hash($newPassword, PASSWORD_BCRYPT, ['cost' => 12]),
            'refresh_token' => null, // Invalida todas as sessões
        ]);
    }
}
