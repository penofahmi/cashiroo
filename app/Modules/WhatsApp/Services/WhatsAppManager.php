<?php

namespace App\Modules\WhatsApp\Services;

use App\Core\Contracts\WhatsAppDriverInterface;
use App\Core\Models\Outlet;
use App\Core\Models\OutletModule;
use App\Core\Models\Transaction;
use App\Models\User;
use App\Modules\WhatsApp\Drivers\HttpWhatsAppDriver;
use App\Modules\WhatsApp\Drivers\LogWhatsAppDriver;
use App\Modules\WhatsApp\Models\WhatsAppMessageLog;

class WhatsAppManager
{
    /**
     * @return array<string, mixed>
     */
    public function configForOutlet(?Outlet $outlet): array
    {
        $defaults = [
            'driver' => (string) config('cashiroo.whatsapp.default_driver', 'log'),
            'gateway_url' => (string) config('cashiroo.whatsapp.drivers.webhook.base_url', 'http://127.0.0.1:3001'),
            'api_key' => (string) (config('cashiroo.whatsapp.drivers.webhook.api_key') ?? ''),
            'webhook_secret' => '',
            'send_receipt_enabled' => true,
            'order_inbox_enabled' => true,
            'auto_confirm_order' => true,
        ];

        if (! $outlet) {
            return $defaults;
        }

        $record = OutletModule::query()
            ->where('outlet_id', $outlet->id)
            ->where('module_key', 'whatsapp')
            ->first();

        return array_merge($defaults, $record?->config ?? []);
    }

    public function driverForOutlet(?Outlet $outlet): WhatsAppDriverInterface
    {
        $config = $this->configForOutlet($outlet);

        if (($config['driver'] ?? 'log') === 'webhook' && ! empty($config['gateway_url'])) {
            return new HttpWhatsAppDriver(
                baseUrl: (string) $config['gateway_url'],
                apiKey: ($config['api_key'] ?? '') ?: null,
            );
        }

        return new LogWhatsAppDriver;
    }

    public function normalizePhone(string $raw): string
    {
        $clean = preg_replace('/[^0-9]/', '', $raw) ?? '';

        if (str_starts_with($clean, '0')) {
            return '62'.substr($clean, 1);
        }

        if (str_starts_with($clean, '8')) {
            return '62'.$clean;
        }

        return $clean;
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function sendForOutlet(
        Outlet $outlet,
        string $phone,
        string $message,
        string $messageType = 'general',
        ?User $user = null,
        array $metadata = [],
    ): WhatsAppMessageLog {
        $normalizedPhone = $this->normalizePhone($phone);
        $driver = $this->driverForOutlet($outlet);
        $result = $driver->sendText($normalizedPhone, $message, $metadata);

        return WhatsAppMessageLog::query()->create([
            'outlet_id' => $outlet->id,
            'user_id' => $user?->id ?? auth()->id(),
            'direction' => 'outbound',
            'phone' => $normalizedPhone,
            'message_type' => $messageType,
            'body' => $message,
            'driver' => $driver->driverName(),
            'status' => ($result['ok'] ?? false) ? 'sent' : 'failed',
            'external_id' => $result['message_id'] ?? null,
            'error_message' => $result['error'] ?? null,
            'sent_at' => now(),
        ]);
    }

    public function formatReceiptText(Outlet $outlet, Transaction $transaction): string
    {
        $transaction->loadMissing(['items', 'payments', 'customer']);

        $lines = [
            "*STRUK DIGITAL — {$outlet->name}*",
            "Nota: `{$transaction->invoice_number}`",
            'Waktu: '.($transaction->transacted_at?->format('d M Y H:i') ?? now()->format('d M Y H:i')),
            'Pelanggan: '.($transaction->customer?->name ?? 'Pelanggan Umum'),
            '--------------------------------',
        ];

        foreach ($transaction->items as $item) {
            $qty = rtrim(rtrim(number_format($item->quantity, 3, '.', ''), '0'), '.');
            $sub = number_format($item->subtotal, 0, ',', '.');
            $lines[] = "• {$item->item_name} ({$qty} {$item->unit}) — Rp {$sub}";
        }

        $lines[] = '--------------------------------';

        if ($transaction->discount_amount > 0) {
            $lines[] = 'Diskon: -Rp '.number_format($transaction->discount_amount, 0, ',', '.');
        }

        $lines[] = '*TOTAL: Rp '.number_format($transaction->total_amount, 0, ',', '.').'*';
        $lines[] = 'Dibayar: Rp '.number_format($transaction->paid_amount, 0, ',', '.');

        if ($transaction->change_amount > 0) {
            $lines[] = 'Kembali: Rp '.number_format($transaction->change_amount, 0, ',', '.');
        }

        $lines[] = '';
        $lines[] = $outlet->receipt_footer ?: 'Terima kasih telah berbelanja!';

        return implode("\n", $lines);
    }
}
