import { Head, router } from '@inertiajs/react';
import { Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { VehicleFormCard } from '@/components/workshop/vehicle-form-card';
import { formatRupiah, WORKSHOP_STATUS_LABELS } from '@/lib/format';
import type { ContactRecord, WorkshopVehicleOption } from '@/types';

export default function WorkshopVehiclesPage({
    vehicles,
    customers,
    filters,
}: {
    vehicles: WorkshopVehicleOption[];
    customers: ContactRecord[];
    filters: { search: string };
}) {
    const [search, setSearch] = useState(filters.search);

    const applySearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/modules/workshop/vehicles',
            { search },
            { preserveState: true },
        );
    };

    return (
        <>
            <Head title="Kendaraan & Riwayat Servis" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Kendaraan & Riwayat Servis"
                    description="Database plat nomor pelanggan, kilometer terakhir, dan riwayat servis sebelumnya."
                    actions={
                        <form onSubmit={applySearch} className="flex gap-2">
                            <div className="relative">
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari plat / merk..."
                                    className="h-9 w-48 pl-8"
                                />
                            </div>
                            <Button type="submit" size="sm" className="h-9">
                                Cari
                            </Button>
                        </form>
                    }
                />

                <div className="grid gap-6 lg:grid-cols-3">
                    <VehicleFormCard customers={customers} />

                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="text-base">
                                Kendaraan Terdaftar ({vehicles.length})
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {vehicles.length === 0 ? (
                                <p className="py-10 text-center text-sm text-muted-foreground">
                                    Belum ada data kendaraan.
                                </p>
                            ) : (
                                vehicles.map((v) => (
                                    <div
                                        key={v.id}
                                        className="space-y-2 rounded-lg border p-3.5 text-xs"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="font-mono text-sm font-bold">
                                                        {v.plate_number}
                                                    </span>
                                                    <Badge variant="secondary">
                                                        {v.vehicle_type}
                                                    </Badge>
                                                    <Badge variant="outline">
                                                        {v.work_orders_count ??
                                                            0}{' '}
                                                        servis
                                                    </Badge>
                                                </div>
                                                <p className="mt-0.5 text-muted-foreground">
                                                    {v.brand} {v.model}{' '}
                                                    {v.year
                                                        ? `(${v.year})`
                                                        : ''}{' '}
                                                    · Pemilik: {v.customer_name}{' '}
                                                    · KM:{' '}
                                                    {v.last_km.toLocaleString(
                                                        'id-ID',
                                                    )}
                                                </p>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="size-7 text-destructive"
                                                onClick={() =>
                                                    router.delete(
                                                        `/modules/workshop/vehicles/${v.id}`,
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            >
                                                <Trash2 className="size-3.5" />
                                            </Button>
                                        </div>

                                        {v.recent_services &&
                                            v.recent_services.length > 0 && (
                                                <div className="space-y-1 rounded bg-muted/40 p-2">
                                                    {v.recent_services.map(
                                                        (svc) => (
                                                            <div
                                                                key={svc.id}
                                                                className="flex justify-between gap-2"
                                                            >
                                                                <span>
                                                                    {
                                                                        svc.created_at
                                                                    }{' '}
                                                                    ·{' '}
                                                                    <strong>
                                                                        {
                                                                            svc.wo_number
                                                                        }
                                                                    </strong>{' '}
                                                                    —{' '}
                                                                    {
                                                                        svc.complaint
                                                                    }
                                                                </span>
                                                                <span className="shrink-0 font-medium">
                                                                    {WORKSHOP_STATUS_LABELS[
                                                                        svc
                                                                            .status
                                                                    ] ??
                                                                        svc.status}{' '}
                                                                    ·{' '}
                                                                    {formatRupiah(
                                                                        svc.subtotal,
                                                                    )}
                                                                </span>
                                                            </div>
                                                        ),
                                                    )}
                                                </div>
                                            )}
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

WorkshopVehiclesPage.layout = {
    breadcrumbs: [
        { title: 'Kendaraan & Riwayat', href: '/modules/workshop/vehicles' },
    ],
};
