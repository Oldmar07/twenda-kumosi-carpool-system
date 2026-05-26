<?php
/**
 * TWENDA KUMOSI - Repositório de Utilizadores
 * repositories/UserRepository.php
 *
 * Toda interação com a tabela `users` passa por aqui.
 * Usa prepared statements em todas as queries.
 */

class UserRepository
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    /** Colunas públicas (sem password_hash, tokens sensíveis) */
    private const PUBLIC_COLS = '
        id, uuid, name, email, phone, role, avatar, gender, date_of_birth,
        bio, language, theme, email_verified, email_verified_at, is_active,
        is_blocked, phone_verified, phone_verified_at, identity_verified,
        identity_verified_at, terms_accepted_at, cancellation_count,
        cancellation_rate, car_model, car_plate, car_color, car_year, driver_license,
        total_trips, total_earnings, average_rating, total_ratings,
        last_login_at, last_seen_at, created_at, updated_at
    ';

    public function findById(int $id): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT ' . self::PUBLIC_COLS . ' FROM users WHERE id = ? AND deleted_at IS NULL'
        );
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    public function findByUuid(string $uuid): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT ' . self::PUBLIC_COLS . ' FROM users WHERE uuid = ? AND deleted_at IS NULL'
        );
        $stmt->execute([$uuid]);
        return $stmt->fetch() ?: null;
    }

    public function findByEmail(string $email): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT * FROM users WHERE email = ? AND deleted_at IS NULL'
        );
        $stmt->execute([strtolower($email)]);
        return $stmt->fetch() ?: null;
    }

    public function findFullById(int $id): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT * FROM users WHERE id = ? AND deleted_at IS NULL LIMIT 1'
        );
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    public function findByVerificationToken(string $token): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT * FROM users WHERE email_verification_token = ? AND deleted_at IS NULL LIMIT 1'
        );
        $stmt->execute([$token]);
        return $stmt->fetch() ?: null;
    }

    public function findByPasswordResetToken(string $token): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT * FROM users WHERE password_reset_token = ? AND deleted_at IS NULL LIMIT 1'
        );
        $stmt->execute([$token]);
        return $stmt->fetch() ?: null;
    }

    public function emailExists(string $email): bool
    {
        $stmt = $this->db->prepare(
            'SELECT COUNT(*) FROM users WHERE email = ? AND deleted_at IS NULL'
        );
        $stmt->execute([strtolower($email)]);
        return (int)$stmt->fetchColumn() > 0;
    }

    public function phoneExists(string $phone): bool
    {
        $stmt = $this->db->prepare(
            'SELECT COUNT(*) FROM users WHERE phone = ? AND deleted_at IS NULL'
        );
        $stmt->execute([$phone]);
        return (int)$stmt->fetchColumn() > 0;
    }

    /**
     * Cria um novo utilizador.
     */
    public function create(array $data): int
    {
        $stmt = $this->db->prepare('
            INSERT INTO users (
                uuid, name, email, phone, password_hash, role,
                date_of_birth, language, email_verified, email_verified_at,
                email_verification_token, verification_expires_at, terms_accepted_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            $data['uuid'],
            $data['name'],
            strtolower($data['email']),
            $data['phone']    ?? null,
            $data['password_hash'],
            $data['role']     ?? 'passenger',
            $data['date_of_birth'] ?? null,
            $data['language'] ?? 'pt',
            (int)($data['email_verified'] ?? 0),
            $data['email_verified_at'] ?? null,
            $data['email_verification_token'] ?? null,
            $data['verification_expires_at'] ?? null,
            $data['terms_accepted_at'] ?? null,
        ]);
        return (int)$this->db->lastInsertId();
    }

    /**
     * Atualiza campos do perfil.
     */
    public function update(int $id, array $fields): bool
    {
        if (empty($fields)) return false;

        $allowed = [
            'name', 'phone', 'bio', 'gender', 'date_of_birth', 'language', 'theme',
            'car_model', 'car_plate', 'car_color', 'car_year', 'driver_license',
            'avatar', 'password_hash', 'last_login_at', 'last_seen_at', 'refresh_token',
            'refresh_token_expires_at', 'email_verified', 'email_verified_at',
            'email_verification_token', 'verification_expires_at',
            'password_reset_token', 'password_reset_expires_at',
            'is_active', 'is_blocked', 'blocked_reason', 'blocked_at',
            'total_trips', 'total_earnings', 'average_rating', 'total_ratings',
            'phone_verified', 'phone_verified_at', 'identity_verified',
            'identity_verified_at', 'terms_accepted_at', 'cancellation_count',
            'cancellation_rate',
        ];

        $set    = [];
        $values = [];
        foreach ($fields as $col => $val) {
            if (in_array($col, $allowed, true)) {
                $set[]    = "`$col` = ?";
                $values[] = $val;
            }
        }

        if (empty($set)) return false;

        $values[] = $id;
        $sql = 'UPDATE users SET ' . implode(', ', $set) . ' WHERE id = ?';
        return $this->db->prepare($sql)->execute($values);
    }

    /**
     * Soft delete.
     */
    public function softDelete(int $id): bool
    {
        return $this->db->prepare(
            'UPDATE users SET deleted_at = NOW() WHERE id = ?'
        )->execute([$id]);
    }

    /**
     * Lista utilizadores com paginação e filtros.
     */
    public function paginate(array $filters = [], int $limit = 15, int $offset = 0): array
    {
        $where  = ['u.deleted_at IS NULL'];
        $params = [];

        if (!empty($filters['role'])) {
            $where[]  = 'u.role = ?';
            $params[] = $filters['role'];
        }
        if (!empty($filters['search'])) {
            $where[]  = '(u.name LIKE ? OR u.email LIKE ?)';
            $like     = '%' . $filters['search'] . '%';
            $params[] = $like;
            $params[] = $like;
        }
        if (isset($filters['is_blocked'])) {
            $where[]  = 'u.is_blocked = ?';
            $params[] = (int)$filters['is_blocked'];
        }

        $whereClause = 'WHERE ' . implode(' AND ', $where);

        // Total
        $countStmt = $this->db->prepare("SELECT COUNT(*) FROM users u $whereClause");
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        // Dados
        $params[] = $limit;
        $params[] = $offset;
        $stmt = $this->db->prepare("
            SELECT " . self::PUBLIC_COLS . "
            FROM users u $whereClause
            ORDER BY u.created_at DESC
            LIMIT ? OFFSET ?
        ");
        $stmt->execute($params);

        return ['total' => $total, 'data' => $stmt->fetchAll()];
    }

    /**
     * Recalcula a média de avaliações do utilizador.
     */
    public function recalcRating(int $userId): void
    {
        $stmt = $this->db->prepare(
            'SELECT COUNT(*) as total, COALESCE(AVG(score), 0) as avg FROM ratings WHERE rated_id = ?'
        );
        $stmt->execute([$userId]);
        $row = $stmt->fetch();

        $this->update($userId, [
            'average_rating' => round((float)$row['avg'], 2),
            'total_ratings'  => (int)$row['total'],
        ]);
    }
}
