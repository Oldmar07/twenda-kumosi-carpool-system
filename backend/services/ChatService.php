<?php

class ChatService
{
    public function __construct(private ChatRepository $chat) {}

    public function list(int $userId): array
    {
        return array_map([$this, 'normalizeConversation'], $this->chat->conversationsForUser($userId));
    }

    public function show(string $key, int $userId): array
    {
        $conversation = $this->chat->findForUser($key, $userId);
        if (!$conversation) Response::notFound('Conversa nao encontrada.');

        return [
            'conversation' => $this->normalizeConversation($conversation),
            'messages' => array_map([$this, 'normalizeMessage'], $this->chat->messages((int)$conversation['id'])),
        ];
    }

    public function byBooking(string $bookingKey, int $userId): array
    {
        $conversation = $this->chat->findByBookingForUser($bookingKey, $userId);
        if (!$conversation) Response::notFound('Conversa nao encontrada para esta reserva.');

        return $this->show((string)$conversation['id'], $userId);
    }

    public function send(string $key, int $userId, array $data): array
    {
        $conversation = $this->chat->findForUser($key, $userId);
        if (!$conversation) Response::notFound('Conversa nao encontrada.');

        $type = $data['type'] ?? 'text';
        if (!in_array($type, ['text', 'location'], true)) {
            Response::badRequest('Tipo de mensagem invalido.');
        }

        $body = trim((string)($data['body'] ?? ''));
        if ($type === 'text' && $body === '') {
            Response::badRequest('Escreva uma mensagem.');
        }

        $messageId = $this->chat->createMessage((int)$conversation['id'], $userId, [
            'type' => $type,
            'body' => $body,
            'latitude' => $data['latitude'] ?? null,
            'longitude' => $data['longitude'] ?? null,
        ]);

        $recipientId = (int)$conversation['driver_id'] === $userId
            ? (int)$conversation['passenger_id']
            : (int)$conversation['driver_id'];

        $messages = $this->chat->messages((int)$conversation['id'], 1);
        $message = $this->normalizeMessage($messages[0] ?? ['id' => $messageId]);

        NotificationService::create(
            $recipientId,
            'message_received',
            'Nova mensagem recebida.',
            $type === 'location'
                ? "{$message['sender_name']} partilhou uma localizacao."
                : "{$message['sender_name']}: " . substr($body, 0, 120),
            [
                'conversation_id' => (int)$conversation['id'],
                'conversation_uuid' => $conversation['uuid'],
                'message_id' => $messageId,
                'sender_id' => $userId,
                'route' => "/chat/{$conversation['uuid']}",
            ]
        );

        return $message;
    }

    private function normalizeConversation(array $row): array
    {
        return [
            'id' => (int)$row['id'],
            'uuid' => $row['uuid'],
            'trip_id' => (int)$row['trip_id'],
            'booking_id' => (int)$row['booking_id'],
            'driver_id' => (int)$row['driver_id'],
            'passenger_id' => (int)$row['passenger_id'],
            'driver' => ['id' => (int)$row['driver_id'], 'name' => $row['driver_name'] ?? 'Motorista', 'avatar' => $row['driver_avatar'] ?? null],
            'passenger' => ['id' => (int)$row['passenger_id'], 'name' => $row['passenger_name'] ?? 'Passageiro', 'avatar' => $row['passenger_avatar'] ?? null],
            'trip' => [
                'origin' => $row['origin_address'] ?? '',
                'destination' => $row['dest_address'] ?? '',
                'departure_time' => trim(($row['departure_date'] ?? '') . ' ' . ($row['departure_time'] ?? '')),
            ],
            'last_message' => $row['last_message'] ?? null,
            'last_message_type' => $row['last_message_type'] ?? null,
            'last_message_at' => $row['last_message_at'] ?? null,
            'created_at' => $row['created_at'] ?? null,
        ];
    }

    private function normalizeMessage(array $row): array
    {
        return [
            'id' => (int)$row['id'],
            'uuid' => $row['uuid'] ?? '',
            'conversation_id' => (int)($row['conversation_id'] ?? 0),
            'sender_id' => (int)($row['sender_id'] ?? 0),
            'sender_name' => $row['sender_name'] ?? '',
            'sender_avatar' => $row['sender_avatar'] ?? null,
            'type' => $row['type'] ?? 'text',
            'body' => $row['body'] ?? '',
            'latitude' => isset($row['latitude']) ? (float)$row['latitude'] : null,
            'longitude' => isset($row['longitude']) ? (float)$row['longitude'] : null,
            'created_at' => $row['created_at'] ?? null,
        ];
    }
}
