import { Head, router } from '@inertiajs/react';
import { Plus, Power, TicketPercent, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { CampaignCreateDialog } from '@/components/promo/campaign-create-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { formatRupiah } from '@/lib/format';
import type { PromoCampaignRecord } from '@/types';

export default function PromoCampaignsPage({
    campaigns,
}: {
    campaigns: PromoCampaignRecord[];
}) {
    const [createOpen, setCreateOpen] = useState(false);

    const toggleCampaign = (id: number) => {
        router.post(
            `/modules/promo/campaigns/${id}/toggle`,
            {},
            { preserveScroll: true },
        );
    };

    const deleteCampaign = (c: PromoCampaignRecord) => {
        if (!window.confirm(`Hapus promo ${c.code}?`)) {
            return;
        }

        router.delete(`/modules/promo/campaigns/${c.id}`, {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="Promo & Bundling" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Promo, Voucher & Paket Bundling"
                    description="Atur kode diskon persentase/nominal dan paket bundling untuk retail, F&B, maupun bengkel."
                    actions={
                        <Button onClick={() => setCreateOpen(true)}>
                            <Plus className="mr-2 size-4" />
                            Buat Promo Baru
                        </Button>
                    }
                />

                {campaigns.length === 0 ? (
                    <div className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
                        Belum ada promo atau paket bundling. Klik Buat Promo
                        Baru untuk memulai.
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {campaigns.map((c) => (
                            <Card
                                key={c.id}
                                className="flex flex-col justify-between"
                            >
                                <CardHeader className="pb-2">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <CardTitle className="flex items-center gap-2 text-base">
                                                <TicketPercent className="size-4 text-primary" />
                                                <span className="font-mono">
                                                    {c.code}
                                                </span>
                                            </CardTitle>
                                            <CardDescription className="mt-0.5">
                                                {c.name}
                                            </CardDescription>
                                        </div>
                                        <Badge
                                            variant={
                                                c.is_active
                                                    ? 'default'
                                                    : 'secondary'
                                            }
                                        >
                                            {c.is_active
                                                ? 'Aktif'
                                                : 'Nonaktif'}
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-2 text-xs">
                                    <p className="text-lg font-bold text-primary">
                                        {c.discount_type === 'percent'
                                            ? `Diskon ${c.discount_value}%`
                                            : `Potongan ${formatRupiah(c.discount_value)}`}
                                    </p>
                                    <div className="space-y-1 text-muted-foreground">
                                        <p>
                                            Tipe:{' '}
                                            {c.campaign_type === 'bundle'
                                                ? 'Paket Bundling'
                                                : 'Voucher Diskon'}
                                        </p>
                                        <p>
                                            Min. Belanja:{' '}
                                            {formatRupiah(c.min_purchase)}
                                            {c.max_discount
                                                ? ` • Maks ${formatRupiah(c.max_discount)}`
                                                : ''}
                                        </p>
                                        <p>
                                            Kuota: {c.usage_count}
                                            {c.usage_limit
                                                ? ` / ${c.usage_limit}`
                                                : ' (tak terbatas)'}
                                        </p>
                                        {(c.starts_at || c.ends_at) && (
                                            <p>
                                                Periode: {c.starts_at ?? '-'} s.d.{' '}
                                                {c.ends_at ?? '-'}
                                            </p>
                                        )}
                                    </div>
                                    {c.bundle_items.length > 0 && (
                                        <div className="flex flex-wrap gap-1 pt-1">
                                            {c.bundle_items.map((item, idx) => (
                                                <Badge
                                                    key={idx}
                                                    variant="outline"
                                                    className="text-[10px]"
                                                >
                                                    {item}
                                                </Badge>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                                <CardFooter className="flex justify-between border-t pt-3">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => toggleCampaign(c.id)}
                                    >
                                        <Power className="mr-1.5 size-3.5" />
                                        {c.is_active
                                            ? 'Nonaktifkan'
                                            : 'Aktifkan'}
                                    </Button>
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        className="text-muted-foreground hover:text-destructive"
                                        onClick={() => deleteCampaign(c)}
                                    >
                                        <Trash2 className="size-4" />
                                    </Button>
                                </CardFooter>
                            </Card>
                        ))}
                    </div>
                )}

                <CampaignCreateDialog
                    open={createOpen}
                    onOpenChange={setCreateOpen}
                />
            </div>
        </>
    );
}

PromoCampaignsPage.layout = {
    breadcrumbs: [
        { title: 'Promo & Bundling', href: '/modules/promo/campaigns' },
    ],
};
