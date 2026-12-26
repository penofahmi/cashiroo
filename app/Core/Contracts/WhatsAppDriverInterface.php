<?php

namespace App\Core\Contracts;

interface WhatsAppDriverInterface
{
    public function driverName(): string;

    /**
     * @param  array<string, mixed>  $metadata
     * @return array{ok: bool, message_id?: string, error?: string}
     */
    public function sendText(string $phone, string $message, array $metadata = []): array;

    /**
     * @return array{connected: bool, status: string, details?: array<string, mixed>}
     */
    public function healthCheck(): array;
}
