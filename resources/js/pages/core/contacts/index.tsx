import { Head, router, useForm } from '@inertiajs/react';
import { Trash2, Truck, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type ContactRow = {
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    address: string | null;
};

export default function ContactsIndex({
    customers,
    suppliers,
}: {
    customers: ContactRow[];
    suppliers: ContactRow[];
}) {
    const customerForm = useForm({
        name: '',
        phone: '',
        address: '',
    });

    const supplierForm = useForm({
        name: '',
        phone: '',
        address: '',
    });

    const submitCustomer = (e: React.FormEvent) => {
        e.preventDefault();
        customerForm.post('/contacts/customers', {
            preserveScroll: true,
            onSuccess: () => customerForm.reset(),
        });
    };

    const submitSupplier = (e: React.FormEvent) => {
        e.preventDefault();
        supplierForm.post('/contacts/suppliers', {
            preserveScroll: true,
            onSuccess: () => supplierForm.reset(),
        });
    };

    return (
        <>
            <Head title="Pelanggan & Supplier" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Pelanggan &amp; Supplier
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Data kontak pelanggan untuk kasir/struk WA/kasbon serta
                        daftar supplier kulakan.
                    </p>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Users className="size-4 text-primary" />
                                Pelanggan ({customers.length})
                            </CardTitle>
                            <CardDescription>
                                Dipakai di POS, kirim struk WA, kasbon
                                kelontong, &amp; riwayat servis bengkel.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <form
                                onSubmit={submitCustomer}
                                className="grid gap-2 sm:grid-cols-3"
                            >
                                <div className="grid gap-1">
                                    <Label className="text-xs">Nama</Label>
                                    <Input
                                        value={customerForm.data.name}
                                        onChange={(e) =>
                                            customerForm.setData(
                                                'name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Bu Siti"
                                        required
                                    />
                                </div>
                                <div className="grid gap-1">
                                    <Label className="text-xs">No. WA</Label>
                                    <Input
                                        value={customerForm.data.phone}
                                        onChange={(e) =>
                                            customerForm.setData(
                                                'phone',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="0812..."
                                    />
                                </div>
                                <div className="flex items-end">
                                    <Button
                                        type="submit"
                                        size="sm"
                                        className="h-9 w-full"
                                        disabled={customerForm.processing}
                                    >
                                        Tambah
                                    </Button>
                                </div>
                            </form>

                            <div className="space-y-2">
                                {customers.map((c) => (
                                    <div
                                        key={c.id}
                                        className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs"
                                    >
                                        <div>
                                            <p className="font-semibold">
                                                {c.name}
                                            </p>
                                            <p className="text-muted-foreground">
                                                {c.phone ?? 'Tanpa nomor WA'}
                                                {c.address
                                                    ? ` · ${c.address}`
                                                    : ''}
                                            </p>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="size-7 text-destructive"
                                            onClick={() =>
                                                router.delete(
                                                    `/contacts/customers/${c.id}`,
                                                    { preserveScroll: true },
                                                )
                                            }
                                        >
                                            <Trash2 className="size-3.5" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Truck className="size-4 text-primary" />
                                Supplier ({suppliers.length})
                            </CardTitle>
                            <CardDescription>
                                Daftar agen, distributor, atau pemasok barang
                                toko.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <form
                                onSubmit={submitSupplier}
                                className="grid gap-2 sm:grid-cols-3"
                            >
                                <div className="grid gap-1">
                                    <Label className="text-xs">Nama</Label>
                                    <Input
                                        value={supplierForm.data.name}
                                        onChange={(e) =>
                                            supplierForm.setData(
                                                'name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Agen Grosir"
                                        required
                                    />
                                </div>
                                <div className="grid gap-1">
                                    <Label className="text-xs">Telepon</Label>
                                    <Input
                                        value={supplierForm.data.phone}
                                        onChange={(e) =>
                                            supplierForm.setData(
                                                'phone',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="0812..."
                                    />
                                </div>
                                <div className="flex items-end">
                                    <Button
                                        type="submit"
                                        size="sm"
                                        className="h-9 w-full"
                                        disabled={supplierForm.processing}
                                    >
                                        Tambah
                                    </Button>
                                </div>
                            </form>

                            <div className="space-y-2">
                                {suppliers.map((s) => (
                                    <div
                                        key={s.id}
                                        className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs"
                                    >
                                        <div>
                                            <p className="font-semibold">
                                                {s.name}
                                            </p>
                                            <p className="text-muted-foreground">
                                                {s.phone ?? 'Tanpa telepon'}
                                                {s.address
                                                    ? ` · ${s.address}`
                                                    : ''}
                                            </p>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="size-7 text-destructive"
                                            onClick={() =>
                                                router.delete(
                                                    `/contacts/suppliers/${s.id}`,
                                                    { preserveScroll: true },
                                                )
                                            }
                                        >
                                            <Trash2 className="size-3.5" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

ContactsIndex.layout = {
    breadcrumbs: [
        { title: 'Pelanggan & Supplier', href: '/contacts' },
    ],
};
