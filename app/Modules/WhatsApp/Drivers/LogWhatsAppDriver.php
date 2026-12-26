<?php

namespace App\Modules\WhatsApp\Drivers;

use App\Core\Contracts\WhatsAppDriverInterface;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class LogWhatsAppDriver implements WhatsAppDriverInterface
{
    public function driverName(): string
    {
        return 'log';
    }

    public function sendText(string $phone, string $message, array $metadata = []): array
    {
        $messageId = 'log_'.Str::uuid()->toString();

        Log::info('[Cashiroo WhatsApp LogDriver] Simulated outgoing message', [
            'message_id' => $messageId,
            'phone' => $phone,
            'message' => $message,
            'metadata' => $metadata,
        ]);

        return [
            'ok' => true,
            'message_id' => $messageId,
        ];
    }

    public function healthCheck(): array
    {
        return [
            'connected' => true,
            'status' => 'simulated',
            'details' => [
                'driver' => 'log',
                'note' => 'Mode simulasi lokal aktif. Jalankan folder whatsapp-gateway/ dan pilih driver HTTP Gateway untuk kirim WhatsApp nyata.',
            ],
        ];
    }
}
