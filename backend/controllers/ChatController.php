<?php

require_once __DIR__ . '/../repositories/ChatRepository.php';
require_once __DIR__ . '/../services/ChatService.php';

class ChatController
{
    private ChatService $chat;

    public function __construct()
    {
        $this->chat = new ChatService(new ChatRepository());
    }

    public function index(): void
    {
        $user = AuthMiddleware::user();
        Response::ok($this->chat->list((int)$user['id']));
    }

    public function show(string $key): void
    {
        $user = AuthMiddleware::user();
        Response::ok($this->chat->show($key, (int)$user['id']));
    }

    public function byBooking(string $bookingKey): void
    {
        $user = AuthMiddleware::user();
        Response::ok($this->chat->byBooking($bookingKey, (int)$user['id']));
    }

    public function send(string $key): void
    {
        $user = AuthMiddleware::user();
        $data = Sanitizer::requestBody();
        Response::created($this->chat->send($key, (int)$user['id'], $data), 'Mensagem enviada.');
    }
}
