<?php
/**
 * TWENDA KUMOSI - Controller de Notificações
 * controllers/NotificationController.php
 */

require_once __DIR__ . '/../services/NotificationService.php';

class NotificationController
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    // ── GET /notifications ────────────────────────────────────
    public function index(): void
    {
        $user   = AuthMiddleware::user();
        $page   = Paginator::parse();
        $onlyUnread = isset($_GET['unread']) && $_GET['unread'] === '1';

        $where  = ['user_id = ?'];
        $params = [$user['id']];
        if ($onlyUnread) { $where[] = 'read_at IS NULL'; }

        $whereStr = 'WHERE ' . implode(' AND ', $where);

        $total = (int)$this->db->prepare(
            "SELECT COUNT(*) FROM notifications $whereStr"
        )->execute($params) ? (function() use ($whereStr, $params) {
            $s = Database::getInstance()->prepare("SELECT COUNT(*) FROM notifications $whereStr");
            $s->execute($params);
            return (int)$s->fetchColumn();
        })() : 0;

        // Corrige o total
        $countStmt = $this->db->prepare("SELECT COUNT(*) FROM notifications $whereStr");
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        $params[] = $page['per_page'];
        $params[] = $page['offset'];

        $stmt = $this->db->prepare("
            SELECT id, uuid, type, title, message, data, read_at, created_at
            FROM notifications $whereStr
            ORDER BY created_at DESC
            LIMIT ? OFFSET ?
        ");
        $stmt->execute($params);
        $items = $stmt->fetchAll();

        // Decodifica JSON do campo data
        foreach ($items as &$item) {
            $item['data'] = $item['data'] ? json_decode($item['data'], true) : null;
        }

        // Conta não lidas
        $unreadStmt = $this->db->prepare(
            'SELECT COUNT(*) FROM notifications WHERE user_id = ? AND read_at IS NULL'
        );
        $unreadStmt->execute([$user['id']]);

        Response::paginated($items, array_merge(
            Paginator::meta($total, $page['page'], $page['per_page']),
            ['unread_count' => (int)$unreadStmt->fetchColumn()]
        ));
    }

    // ── PUT /notifications/{id}/read ──────────────────────────
    public function markRead(string $id): void
    {
        $user = AuthMiddleware::user();
        NotificationService::markRead((int)$id, (int)$user['id']);
        Response::ok(null, __('notifications.marked_read'));
    }

    // ── PUT /notifications/read-all ───────────────────────────
    public function markAllRead(): void
    {
        $user = AuthMiddleware::user();
        NotificationService::markAllRead((int)$user['id']);
        Response::ok(null, __('notifications.all_marked_read'));
    }

    // ── DELETE /notifications/{id} ────────────────────────────
    public function destroy(string $id): void
    {
        $user = AuthMiddleware::user();
        $this->db->prepare(
            'DELETE FROM notifications WHERE id = ? AND user_id = ?'
        )->execute([(int)$id, (int)$user['id']]);
        Response::ok(null, __('notifications.deleted'));
    }
}
