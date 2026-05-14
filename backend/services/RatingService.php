<?php
/**
 * TWENDA KUMOSI - Serviço de Avaliações
 * services/RatingService.php
 */

class RatingService
{
    private PDO            $db;
    private UserRepository $users;

    public function __construct(UserRepository $users)
    {
        $this->db    = Database::getInstance();
        $this->users = $users;
    }

    public function create(array $rater, array $data): array
    {
        // Valida viagem
        $trip = $this->db->prepare(
            'SELECT * FROM trips WHERE uuid = ? AND deleted_at IS NULL LIMIT 1'
        );
        $trip->execute([$data['trip_uuid']]);
        $trip = $trip->fetch();
        if (!$trip) Response::notFound(__('trips.not_found'));

        // Viagem precisa estar concluída
        if ($trip['status'] !== 'completed') {
            Response::badRequest(__('ratings.trip_not_completed'));
        }

        // Valida utilizador a ser avaliado
        $rated = $this->users->findByUuid($data['rated_uuid']);
        if (!$rated) Response::notFound(__('users.not_found'));

        // Determina tipo de avaliação
        $isDriver    = (int)$trip['driver_id'] === (int)$rater['id'];
        $isPassenger = $this->db->prepare(
            "SELECT COUNT(*) FROM bookings
             WHERE trip_id = ? AND passenger_id = ? AND status IN ('accepted', 'completed')"
        );
        $isPassenger->execute([(int)$trip['id'], (int)$rater['id']]);
        $passengerParticipated = (int)$isPassenger->fetchColumn() > 0;

        if (!$isDriver && !$passengerParticipated) {
            Response::forbidden(__('ratings.not_participant'));
        }

        $type = $isDriver ? 'driver_to_passenger' : 'passenger_to_driver';

        // Verifica avaliação duplicada
        $exists = $this->db->prepare(
            'SELECT COUNT(*) FROM ratings WHERE trip_id = ? AND rater_id = ? AND rated_id = ?'
        );
        $exists->execute([(int)$trip['id'], (int)$rater['id'], (int)$rated['id']]);
        if ((int)$exists->fetchColumn() > 0) {
            Response::badRequest(__('ratings.already_rated'));
        }

        $comment = Sanitizer::string($data['comment'] ?? '');
        if ($this->hasOffensiveContent($comment)) {
            Response::badRequest('O comentário contém termos ofensivos e não pode ser publicado.');
        }

        // Insere avaliação
        $uuid = UuidHelper::generate();
        $stmt = $this->db->prepare('
            INSERT INTO ratings (uuid, trip_id, rater_id, rated_id, score, comment, type)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            $uuid,
            (int)$trip['id'],
            (int)$rater['id'],
            (int)$rated['id'],
            (int)$data['score'],
            $comment,
            $type,
        ]);

        // Recalcula média do utilizador avaliado
        $this->users->recalcRating((int)$rated['id']);
        $this->moderateLowRatingUser((int)$rated['id']);

        // Notificação
        NotificationService::create(
            (int)$rated['id'],
            'new_rating',
            __('notifications.new_rating'),
            "{$rater['name']} deixou uma avaliação de {$data['score']} estrela(s).",
            ['trip_uuid' => $trip['uuid']]
        );

        return [
            'uuid'    => $uuid,
            'score'   => (int)$data['score'],
            'comment' => $comment,
            'type'    => $type,
        ];
    }

    public function forUser(string $userUuid, int $limit, int $offset): array
    {
        $user = $this->users->findByUuid($userUuid);
        if (!$user) Response::notFound(__('users.not_found'));

        $countStmt = $this->db->prepare(
            'SELECT COUNT(*) FROM ratings WHERE rated_id = ?'
        );
        $countStmt->execute([(int)$user['id']]);
        $total = (int)$countStmt->fetchColumn();

        $stmt = $this->db->prepare('
            SELECT r.uuid, r.score, r.comment, r.type, r.created_at,
                   u.name AS rater_name, u.avatar AS rater_avatar
            FROM ratings r
            JOIN users u ON u.id = r.rater_id
            WHERE r.rated_id = ?
            ORDER BY r.created_at DESC
            LIMIT ? OFFSET ?
        ');
        $stmt->execute([(int)$user['id'], $limit, $offset]);

        return ['total' => $total, 'data' => $stmt->fetchAll()];
    }

    private function hasOffensiveContent(string $comment): bool
    {
        if ($comment === '') return false;
        $blocked = ['burro', 'idiota', 'estupido', 'estúpido', 'fraude', 'lixo'];
        return (bool)preg_match('/\b(' . implode('|', array_map('preg_quote', $blocked)) . ')\b/iu', $comment);
    }

    private function moderateLowRatingUser(int $userId): void
    {
        $user = $this->users->findById($userId);
        if (!$user) return;

        if ((int)$user['total_ratings'] >= 3 && (float)$user['average_rating'] <= 3.0) {
            $this->users->update($userId, [
                'is_blocked' => 1,
                'blocked_reason' => 'Média de avaliação igual ou inferior a 3 após pelo menos 3 avaliações.',
                'blocked_at' => date('Y-m-d H:i:s'),
            ]);
            Logger::warn('user.auto_blocked.low_rating', [
                'user_id' => $userId,
                'average_rating' => $user['average_rating'],
                'total_ratings' => $user['total_ratings'],
            ]);
        }
    }
}
