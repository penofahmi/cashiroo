import { Head } from '@inertiajs/react';
import { Check, Palette } from 'lucide-react';
import AppearanceTabs from '@/components/appearance-tabs';
import Heading from '@/components/heading';
import { COLOR_THEME_OPTIONS, useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';

export default function Appearance() {
    const { colorTheme, updateColorTheme } = useAppearance();

    return (
        <>
            <Head title="Appearance settings" />

            <h1 className="sr-only">Appearance settings</h1>

            <div className="space-y-8">
                <div className="space-y-4">
                    <Heading
                        variant="small"
                        title="Mode Tampilan"
                        description="Pilih mode terang, gelap, atau ikuti preferensi sistem perangkat Anda."
                    />
                    <AppearanceTabs />
                </div>

                <div className="space-y-4">
                    <Heading
                        variant="small"
                        title="Tema Warna Cashiroo"
                        description="Ganti aksen warna tampilan agar suasana kerja tetap segar di mode terang maupun gelap."
                    />
                    <div className="grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-3">
                        {COLOR_THEME_OPTIONS.map((option) => {
                            const active = colorTheme === option.value;

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() =>
                                        updateColorTheme(option.value)
                                    }
                                    className={cn(
                                        'flex items-center gap-2.5 rounded-lg border p-3 text-left text-sm font-medium transition-all',
                                        active
                                            ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                                            : 'border-border bg-card hover:bg-muted/50',
                                    )}
                                >
                                    <span
                                        className="flex size-5 shrink-0 items-center justify-center rounded-full text-white shadow-xs"
                                        style={{
                                            backgroundColor: option.swatch,
                                        }}
                                    >
                                        {active ? (
                                            <Check className="size-3" />
                                        ) : (
                                            <Palette className="size-3 opacity-75" />
                                        )}
                                    </span>
                                    <span className="truncate">
                                        {option.label}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </>
    );
}

Appearance.layout = {
    breadcrumbs: [
        {
            title: 'Appearance settings',
            href: editAppearance(),
        },
    ],
};
