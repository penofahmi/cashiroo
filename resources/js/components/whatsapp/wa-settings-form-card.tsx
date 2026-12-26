import { useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    Copy,
    Send,
    Settings2,
    Webhook,
    WifiOff,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { WhatsAppConfig, WhatsAppHealth } from '@/types';

export function WaSettingsFormCard({
    config,
    health,
    webhookUrl,
}: {
    config: WhatsAppConfig;
    health: WhatsAppHealth;
    webhookUrl: string | null;
}) {
    const settingsForm = useForm({
        driver: config.driver || 'log',
        gateway_url: config.gateway_url || '',
        api_key: config.api_key || '',
        webhook_secret: config.webhook_secret || '',
        send_receipt_enabled: Boolean(config.send_receipt_enabled),
        order_inbox_enabled: Boolean(config.order_inbox_enabled),
        auto_confirm_order: Boolean(config.auto_confirm_order),
    });

    const testForm = useForm({
        phone: '',
        message: 'Halo! Ini pesan uji coba dari Cashiroo WhatsApp Gateway.',
    });

    const saveSettings = (e: FormEvent) => {
        e.preventDefault();
        settingsForm.post('/modules/whatsapp/settings', {
            preserveScroll: true,
        });
    };

    const sendTest = (e: FormEvent) => {
        e.preventDefault();
        testForm.post('/modules/whatsapp/settings/test', {
            preserveScroll: true,
        });
    };

    const copyWebhook = async () => {
        if (!webhookUrl) {
            return;
        }

        try {
            await navigator.clipboard.writeText(webhookUrl);
            toast.success('URL Webhook disalin ke clipboard.');
        } catch {
            toast.error('Gagal menyalin URL webhook.');
        }
    };

    return (
        <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
                <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Settings2 className="size-4 text-primary" />
                                Konfigurasi Gateway &amp; Driver
                            </CardTitle>
                            <CardDescription>
                                Pilih mode Log Lokal untuk uji coba offline atau
                                sambungkan ke gateway Baileys/HTTP di laptop
                                Laragon Anda.
                            </CardDescription>
                        </div>
                        <Badge
                            variant={health.ok ? 'default' : 'destructive'}
                            className="gap-1"
                        >
                            {health.ok ? (
                                <CheckCircle2 className="size-3.5" />
                            ) : (
                                <WifiOff className="size-3.5" />
                            )}
                            {health.ok ? 'Gateway Aktif' : 'Tidak Terhubung'}
                        </Badge>
                    </div>
                </CardHeader>

                <CardContent>
                    <form onSubmit={saveSettings} className="space-y-4">
                        <div className="rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                            Status driver ({health.driver}):{' '}
                            <span className="font-medium text-foreground">
                                {health.message}
                            </span>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label>Driver Pengiriman</Label>
                                <Select
                                    value={settingsForm.data.driver}
                                    onValueChange={(value) =>
                                        settingsForm.setData('driver', value)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="log">
                                            Log Lokal (Simulasi / Offline)
                                        </SelectItem>
                                        <SelectItem value="webhook">
                                            HTTP Gateway (Baileys / Node Lokal)
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="wa-gateway-url">
                                    Base URL Gateway
                                </Label>
                                <Input
                                    id="wa-gateway-url"
                                    value={settingsForm.data.gateway_url}
                                    onChange={(e) =>
                                        settingsForm.setData(
                                            'gateway_url',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="http://127.0.0.1:3001"
                                />
                                {settingsForm.errors.gateway_url && (
                                    <p className="text-xs text-destructive">
                                        {settingsForm.errors.gateway_url}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="wa-api-key">
                                    API Key / Bearer Token (Opsional)
                                </Label>
                                <Input
                                    id="wa-api-key"
                                    type="password"
                                    value={settingsForm.data.api_key}
                                    onChange={(e) =>
                                        settingsForm.setData(
                                            'api_key',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Token gateway Anda"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="wa-webhook-secret">
                                    Webhook Secret (Header X-Webhook-Secret)
                                </Label>
                                <Input
                                    id="wa-webhook-secret"
                                    value={settingsForm.data.webhook_secret}
                                    onChange={(e) =>
                                        settingsForm.setData(
                                            'webhook_secret',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="rahasia-outlet-ini"
                                />
                            </div>
                        </div>

                        <div className="space-y-2 pt-1">
                            <label className="flex items-center gap-2 text-sm">
                                <Checkbox
                                    checked={
                                        settingsForm.data.send_receipt_enabled
                                    }
                                    onCheckedChange={(checked) =>
                                        settingsForm.setData(
                                            'send_receipt_enabled',
                                            Boolean(checked),
                                        )
                                    }
                                />
                                <span>
                                    Aktifkan tombol Kirim Struk Digital WA di
                                    modal struk POS
                                </span>
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                                <Checkbox
                                    checked={
                                        settingsForm.data.order_inbox_enabled
                                    }
                                    onCheckedChange={(checked) =>
                                        settingsForm.setData(
                                            'order_inbox_enabled',
                                            Boolean(checked),
                                        )
                                    }
                                />
                                <span>
                                    Terima pesanan masuk ke halaman Order Masuk
                                    WA
                                </span>
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                                <Checkbox
                                    checked={
                                        settingsForm.data.auto_confirm_order
                                    }
                                    onCheckedChange={(checked) =>
                                        settingsForm.setData(
                                            'auto_confirm_order',
                                            Boolean(checked),
                                        )
                                    }
                                />
                                <span>
                                    Kirim balasan otomatis saat order diproses
                                    kasir
                                </span>
                            </label>
                        </div>

                        <div className="flex justify-end">
                            <Button
                                type="submit"
                                disabled={settingsForm.processing}
                            >
                                {settingsForm.processing
                                    ? 'Menyimpan...'
                                    : 'Simpan Pengaturan'}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

            <div className="space-y-6">
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Webhook className="size-4 text-primary" />
                            Endpoint Webhook Masuk
                        </CardTitle>
                        <CardDescription>
                            Arahkan bot WhatsApp lokal Anda untuk POST pesan
                            masuk ke URL outlet ini.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3 text-xs">
                        <div className="flex items-center gap-2">
                            <Input
                                readOnly
                                value={webhookUrl ?? '-'}
                                className="font-mono text-xs"
                            />
                            <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                onClick={copyWebhook}
                                disabled={!webhookUrl}
                            >
                                <Copy className="size-4" />
                            </Button>
                        </div>
                        <pre className="overflow-x-auto rounded-md border bg-muted/50 p-2.5 font-mono text-[11px]">
{`POST ${webhookUrl ?? '/webhooks/whatsapp/{outlet}'}
Header: X-Webhook-Secret: <secret>
{
  "sender_name": "Ibu Ani",
  "sender_phone": "08123456789",
  "message": "Pesan beras 5kg 1 sak"
}`}
                        </pre>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Send className="size-4 text-primary" />
                            Tes Kirim Pesan
                        </CardTitle>
                        <CardDescription>
                            Uji koneksi driver aktif ke nomor tujuan.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={sendTest} className="space-y-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="wa-test-phone">
                                    Nomor WhatsApp Tujuan
                                </Label>
                                <Input
                                    id="wa-test-phone"
                                    value={testForm.data.phone}
                                    onChange={(e) =>
                                        testForm.setData(
                                            'phone',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="08123456789"
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="wa-test-message">
                                    Isi Pesan Tes
                                </Label>
                                <Textarea
                                    id="wa-test-message"
                                    rows={3}
                                    value={testForm.data.message}
                                    onChange={(e) =>
                                        testForm.setData(
                                            'message',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                            <Button
                                type="submit"
                                size="sm"
                                className="w-full"
                                disabled={testForm.processing}
                            >
                                <Send className="mr-2 size-3.5" />
                                {testForm.processing
                                    ? 'Mengirim...'
                                    : 'Kirim Pesan Tes'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
