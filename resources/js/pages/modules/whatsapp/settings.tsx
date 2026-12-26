import { Head, Link } from '@inertiajs/react';
import { MessageCircle } from 'lucide-react';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { WaMessageLogsCard } from '@/components/whatsapp/wa-message-logs-card';
import { WaSettingsFormCard } from '@/components/whatsapp/wa-settings-form-card';
import { useCashiroo } from '@/hooks/use-cashiroo';
import type {
    WhatsAppConfig,
    WhatsAppHealth,
    WhatsAppMessageLogRecord,
} from '@/types';

export default function WhatsAppSettingsPage({
    config,
    health,
    webhookUrl,
    logs,
}: {
    config: WhatsAppConfig;
    health: WhatsAppHealth;
    webhookUrl: string | null;
    logs: WhatsAppMessageLogRecord[];
}) {
    const { hasPermission } = useCashiroo();

    return (
        <>
            <Head title="Pengaturan WhatsApp Gateway" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Pengaturan WhatsApp Gateway"
                    description="Atur driver pengiriman (Log Lokal atau HTTP/Baileys Gateway), rahasia webhook per outlet, dan pantau riwayat pesan."
                    actions={
                        hasPermission('whatsapp.inbox.handle') ? (
                            <Button asChild variant="outline">
                                <Link href="/modules/whatsapp/inbox">
                                    <MessageCircle className="mr-2 size-4" />
                                    Buka Order Masuk WA
                                </Link>
                            </Button>
                        ) : undefined
                    }
                />

                <WaSettingsFormCard
                    config={config}
                    health={health}
                    webhookUrl={webhookUrl}
                />

                <WaMessageLogsCard logs={logs} />
            </div>
        </>
    );
}

WhatsAppSettingsPage.layout = {
    breadcrumbs: [
        { title: 'Pengaturan WA', href: '/modules/whatsapp/settings' },
    ],
};
