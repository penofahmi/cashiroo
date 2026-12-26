<?php

namespace App\Modules\WhatsApp\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\OutletModule;
use App\Core\Support\AuditLogger;
use App\Http\Controllers\Controller;
use App\Modules\WhatsApp\Models\WhatsAppMessageLog;
use App\Modules\WhatsApp\Services\WhatsAppManager;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class WhatsAppSettingsController extends Controller
{
    public function index(OutletContext $outletContext, WhatsAppManager $waManager): Response
    {
        $outlet = $outletContext->current();
        $config = $waManager->configForOutlet($outlet);
        $driver = $waManager->driverForOutlet($outlet);
        $rawHealth = $driver->healthCheck();
        $health = [
            'ok' => (bool) ($rawHealth['connected'] ?? false),
            'driver' => (string) ($rawHealth['details']['driver'] ?? $driver->driverName()),
            'message' => (string) ($rawHealth['details']['note'] ?? $rawHealth['status'] ?? 'Tidak diketahui'),
        ];

        $logs = $outlet
            ? WhatsAppMessageLog::query()
                ->where('outlet_id', $outlet->id)
                ->with('user')
                ->latest('sent_at')
                ->limit(30)
                ->get()
                ->map(fn (WhatsAppMessageLog $log): array => [
                    'id' => $log->id,
                    'direction' => $log->direction,
                    'phone' => $log->phone,
                    'message_type' => $log->message_type,
                    'body' => $log->body,
                    'driver' => $log->driver,
                    'status' => $log->status,
                    'error_message' => $log->error_message,
                    'sent_at' => $log->sent_at?->format('d M Y H:i'),
                    'user_name' => $log->user?->name ?? 'Sistem',
                ])
                ->values()
            : collect();

        return Inertia::render('modules/whatsapp/settings', [
            'config' => $config,
            'health' => $health,
            'webhookUrl' => $outlet ? url("/webhooks/whatsapp/{$outlet->code}") : null,
            'logs' => $logs,
        ]);
    }

    public function update(Request $request, OutletContext $outletContext, WhatsAppManager $waManager): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'driver' => ['required', Rule::in(['log', 'webhook'])],
            'gateway_url' => ['nullable', 'url', 'max:255'],
            'api_key' => ['nullable', 'string', 'max:255'],
            'webhook_secret' => ['nullable', 'string', 'max:120'],
            'send_receipt_enabled' => ['boolean'],
            'order_inbox_enabled' => ['boolean'],
            'auto_confirm_order' => ['boolean'],
        ]);

        $record = OutletModule::query()->firstOrCreate(
            [
                'outlet_id' => $outlet->id,
                'module_key' => 'whatsapp',
            ],
            [
                'is_enabled' => true,
                'enabled_at' => now(),
            ],
        );

        $merged = array_merge($waManager->configForOutlet($outlet), $validated);
        $record->update(['config' => $merged]);

        AuditLogger::record(
            action: 'whatsapp.settings.update',
            description: "Memperbarui konfigurasi WhatsApp Gateway (driver: {$validated['driver']})",
            outlet: $outlet,
            user: $request->user(),
            moduleKey: 'whatsapp',
        );

        return back()->with('success', 'Pengaturan WhatsApp Gateway berhasil disimpan.');
    }

    public function testSend(Request $request, OutletContext $outletContext, WhatsAppManager $waManager): RedirectResponse
    {
        $outlet = $outletContext->current();

        if (! $outlet) {
            return back()->with('error', 'Pilih outlet terlebih dahulu.');
        }

        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:30'],
            'message' => ['required', 'string', 'max:500'],
        ]);

        $log = $waManager->sendForOutlet(
            outlet: $outlet,
            phone: $validated['phone'],
            message: $validated['message'],
            messageType: 'test',
            user: $request->user(),
        );

        if ($log->status !== 'sent') {
            return back()->with('error', 'Tes kirim gagal: '.($log->error_message ?? 'Gateway tidak dapat dijangkau.'));
        }

        return back()->with('success', "Pesan tes berhasil dikirim ke {$log->phone} (driver: {$log->driver}).");
    }
}
