import { Head, Link, usePage } from '@inertiajs/react';
import {
    Blocks,
    MessageCircle,
    ShoppingBasket,
    UtensilsCrossed,
    Wrench,
} from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { dashboard, login } from '@/routes';
/* @chisel-registration */
import { register } from '@/routes';
/* @end-chisel-registration */

const modules = [
    {
        icon: ShoppingBasket,
        title: 'Kelontong & Retail',
        description: 'Barcode, multi-satuan, harga grosir, dan buku kasbon.',
    },
    {
        icon: UtensilsCrossed,
        title: 'F&B / Warung & Kafe',
        description: 'Meja, dine-in/takeaway, varian topping, dan open bill.',
    },
    {
        icon: Wrench,
        title: 'Bengkel & Servis',
        description: 'Data kendaraan, SPK/Work Order, jasa + sparepart, komisi.',
    },
    {
        icon: MessageCircle,
        title: 'WhatsApp Gateway',
        description: 'Order masuk WA ke POS, kirim struk digital & notifikasi.',
    },
];

export default function Welcome() {
    const { auth, name } = usePage().props;

    return (
        <>
            <Head title="Selamat Datang" />

            <div className="flex min-h-screen flex-col bg-background text-foreground">
                <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
                    <div className="flex items-center gap-2.5">
                        <div className="flex size-9 items-center justify-center rounded-lg border bg-card p-1">
                            <AppLogoIcon className="size-7" />
                        </div>
                        <span className="text-lg font-semibold tracking-tight">
                            {name}
                        </span>
                    </div>

                    <nav className="flex items-center gap-2">
                        {auth.user ? (
                            <Button asChild size="sm">
                                <Link href={dashboard()}>Buka Dashboard</Link>
                            </Button>
                        ) : (
                            <>
                                <Button asChild variant="ghost" size="sm">
                                    <Link href={login()}>Masuk</Link>
                                </Button>
                                {/* @chisel-registration */}
                                <Button asChild size="sm">
                                    <Link href={register()}>Daftar</Link>
                                </Button>
                                {/* @end-chisel-registration */}
                            </>
                        )}
                    </nav>
                </header>

                <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-10 px-6 py-10">
                    <div className="flex flex-col items-center gap-5 text-center">
                        <div className="flex size-24 items-center justify-center rounded-2xl border bg-card p-3 shadow-sm">
                            <AppLogoIcon className="size-16" />
                        </div>

                        <Badge variant="secondary" className="gap-1.5">
                            <Blocks className="size-3.5" />
                            Modular Local POS · Laragon Ready
                        </Badge>

                        <div className="max-w-2xl space-y-2">
                            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                                Satu Kasir Modular untuk Semua Usaha Keluarga
                            </h1>
                            <p className="text-sm text-muted-foreground sm:text-base">
                                Aktifkan hanya modul yang dibutuhkan per outlet
                                — dari toko kelontong, warung F&amp;B, bengkel,
                                hingga integrasi pesanan WhatsApp dengan hak
                                akses role yang dinamis.
                            </p>
                        </div>

                        <div className="flex flex-wrap justify-center gap-3">
                            {auth.user ? (
                                <Button asChild size="lg">
                                    <Link href={dashboard()}>
                                        Masuk ke Dashboard
                                    </Link>
                                </Button>
                            ) : (
                                <Button asChild size="lg">
                                    <Link href={login()}>Mulai Kasir</Link>
                                </Button>
                            )}
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {modules.map((item) => (
                            <div
                                key={item.title}
                                className="flex flex-col gap-2 rounded-xl border bg-card p-4"
                            >
                                <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <item.icon className="size-4" />
                                </div>
                                <h2 className="text-sm font-semibold">
                                    {item.title}
                                </h2>
                                <p className="text-xs leading-relaxed text-muted-foreground">
                                    {item.description}
                                </p>
                            </div>
                        ))}
                    </div>
                </main>
            </div>
        </>
    );
}
