<?php

namespace App\Modules\WhatsApp\Drivers;

use App\Core\Contracts\WhatsAppDriverInterface;
use Illuminate\Support\Facades\Http;
use Throwable;

class HttpWhatsAppDriver implements WhatsAppDriverInterface
{
    public function __construct(
        protected string $baseUrl,
        protected ?string $apiKey = null,
    ) {}

    public function driverName(): string
    {
        return 'webhook';
    }

    public function sendText(string $phone, string $message, array $metadata = []): array
    {
        try {
            $request = Http::timeout(8)->acceptJson();

            if ($this->apiKey) {
                $request = $request->withHeaders([
                    'X-API-Key' => $this->apiKey,
                    'Authorization' => "Bearer {$this->apiKey}",
                ]);
            }

            $response = $request->post(rtrim($this->baseUrl, '/').'/send-message', [
                'phone' => $phone,
                'message' => $message,
                'metadata' => $metadata,
            ]);

            if ($response->successful()) {
                return [
                    'ok' => true,
                    'message_id' => (string) ($response->json('message_id') ?? $response->json('id') ?? 'http_sent'),
                ];
            }

            return [
                'ok' => false,
                'error' => "Gateway HTTP {$response->status()}: ".substr($response->body(), 0, 180),
            ];
        } catch (Throwable $e) {
            return [
                'ok' => false,
                'error' => $e->getMessage(),
            ];
        }
    }

    public function healthCheck(): array
    {
        try {
            $request = Http::timeout(4)->acceptJson();

            if ($this->apiKey) {
                $request = $request->withHeaders(['X-API-Key' => $this->apiKey]);
            }

            $response = $request->get(rtrim($this->baseUrl, '/').'/health');

            if (! $response->successful()) {
                return [
                    'connected' => false,
                    'status' => 'unreachable',
                    'details' => [
                        'driver' => 'webhook',
                        'base_url' => $this->baseUrl,
                        'http_status' => $response->status(),
                        'note' => "Gateway merespons HTTP {$response->status()}.",
                    ],
                ];
            }

            $data = $response->json() ?? [];
            $waConnected = (bool) ($data['connected'] ?? true);
            $status = (string) ($data['status'] ?? ($waConnected ? 'connected' : 'awaiting_qr'));
            $phone = $data['phone'] ?? null;

            $note = match (true) {
                $waConnected && $phone => "Terhubung ke WhatsApp (+{$phone}) melalui {$this->baseUrl}.",
                $waConnected => "Gateway aktif di {$this->baseUrl}.",
                $status === 'awaiting_qr' => "Gateway menyala, silakan scan QR WhatsApp di {$this->baseUrl}/",
                default => "Gateway merespons dengan status: {$status}.",
            };

            return [
                'connected' => $waConnected,
                'status' => $status,
                'details' => [
                    'driver' => 'webhook',
                    'base_url' => $this->baseUrl,
                    'phone' => $phone,
                    'note' => $note,
                ],
            ];
        } catch (Throwable $e) {
            return [
                'connected' => false,
                'status' => 'offline',
                'details' => [
                    'driver' => 'webhook',
                    'base_url' => $this->baseUrl,
                    'note' => "Tidak dapat menghubungi gateway di {$this->baseUrl}. Pastikan `npm start` berjalan di folder whatsapp-gateway.",
                    'error' => $e->getMessage(),
                ],
            ];
        }
    }
}
