import { Head, router } from '@inertiajs/react';
import { Filter, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MechanicFormCard } from '@/components/workshop/mechanic-form-card';
import { formatRupiah } from '@/lib/format';
import type { WorkshopMechanicOption } from '@/types';

export default function WorkshopCommissionsPage({
    mechanics,
    filters,
}: {
    mechanics: WorkshopMechanicOption[];
    filters: { from: string; to: string };
}) {
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/modules/workshop/commissions',
            { from, to },
            { preserveState: true },
        );
    };

    const totalCommission = mechanics.reduce(
        (sum, m) => sum + (m.total_commission ?? 0),
        0,
    );

    return (
        <>
            <Head title="Mekanik & Komisi Servis" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Mekanik & Rekap Komisi"
                    description="Kelola daftar mekanik dan hitung komisi otomatis dari seluruh SPK yang sudah lunas."
                    actions={
                        <form
                            onSubmit={applyFilter}
                            className="flex flex-wrap items-end gap-2"
                        >
                            <div className="grid gap-1">
                                <Label className="text-xs">Dari</Label>
                                <Input
                                    type="date"
                                    value={from}
                                    onChange={(e) => setFrom(e.target.value)}
                                    className="h-9"
                                />
                            </div>
                            <div className="grid gap-1">
                                <Label className="text-xs">Sampai</Label>
                                <Input
                                    type="date"
                                    value={to}
                                    onChange={(e) => setTo(e.target.value)}
                                    className="h-9"
                                />
                            </div>
                            <Button type="submit" size="sm" className="h-9">
                                <Filter className="mr-1.5 size-3.5" />
                                Terapkan
                            </Button>
                        </form>
                    }
                />

                <div className="grid gap-6 lg:grid-cols-3">
                    <MechanicFormCard />

                    <Card className="lg:col-span-2">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="text-base">
                                Rekap Komisi Periode ({mechanics.length}{' '}
                                mekanik)
                            </CardTitle>
                            <Badge variant="secondary">
                                Total: {formatRupiah(totalCommission)}
                            </Badge>
                        </CardHeader>
                        <CardContent className="space-y-2.5">
                            {mechanics.length === 0 ? (
                                <p className="py-10 text-center text-sm text-muted-foreground">
                                    Belum ada mekanik terdaftar.
                                </p>
                            ) : (
                                mechanics.map((m) => (
                                    <div
                                        key={m.id}
                                        className="flex flex-col justify-between gap-2 rounded-lg border p-3.5 text-xs sm:flex-row sm:items-center"
                                    >
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-semibold">
                                                    {m.name}
                                                </span>
                                                <Badge variant="outline">
                                                    Komisi{' '}
                                                    {m.commission_percent}%
                                                </Badge>
                                                {m.specialty && (
                                                    <Badge variant="secondary">
                                                        {m.specialty}
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="mt-1 text-muted-foreground">
                                                {m.jobs_count ?? 0} SPK lunas ·
                                                Total Jasa:{' '}
                                                {formatRupiah(
                                                    m.service_revenue,
                                                )}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-3">
                                            <div className="text-right">
                                                <p className="text-[11px] text-muted-foreground">
                                                    Komisi Diterima
                                                </p>
                                                <p className="text-base font-bold text-primary">
                                                    {formatRupiah(
                                                        m.total_commission,
                                                    )}
                                                </p>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="size-8 text-destructive"
                                                onClick={() =>
                                                    router.delete(
                                                        `/modules/workshop/mechanics/${m.id}`,
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

WorkshopCommissionsPage.layout = {
    breadcrumbs: [
        { title: 'Komisi Mekanik', href: '/modules/workshop/commissions' },
    ],
};
