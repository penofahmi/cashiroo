import { Check, Monitor, Moon, Palette, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    type Appearance,
    COLOR_THEME_OPTIONS,
    useAppearance,
} from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';

const modeOptions: { value: Appearance; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Terang', icon: Sun },
    { value: 'dark', label: 'Gelap', icon: Moon },
    { value: 'system', label: 'Sistem', icon: Monitor },
];

export function HeaderThemeToggle() {
    const {
        appearance,
        resolvedAppearance,
        colorTheme,
        updateAppearance,
        updateColorTheme,
    } = useAppearance();

    const activeSwatch = COLOR_THEME_OPTIONS.find(
        (opt) => opt.value === colorTheme,
    )?.swatch;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="relative size-9"
                    aria-label="Ubah mode & tema warna"
                >
                    {resolvedAppearance === 'dark' ? (
                        <Moon className="size-4" />
                    ) : (
                        <Sun className="size-4" />
                    )}
                    {colorTheme !== 'zinc' && activeSwatch && (
                        <span
                            className="absolute right-1.5 bottom-1.5 size-2 rounded-full ring-1 ring-background"
                            style={{ backgroundColor: activeSwatch }}
                        />
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 p-2">
                <DropdownMenuLabel className="px-1.5 py-1 text-xs font-medium text-muted-foreground">
                    Mode Tampilan
                </DropdownMenuLabel>
                <div className="grid grid-cols-3 gap-1 p-1">
                    {modeOptions.map(({ value, label, icon: Icon }) => {
                        const active = appearance === value;

                        return (
                            <button
                                key={value}
                                type="button"
                                onClick={() => updateAppearance(value)}
                                className={cn(
                                    'flex flex-col items-center justify-center gap-1 rounded-md border px-2 py-2 text-[11px] font-medium transition-colors',
                                    active
                                        ? 'border-primary bg-primary/10 text-primary'
                                        : 'border-transparent bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground',
                                )}
                            >
                                <Icon className="size-3.5" />
                                <span>{label}</span>
                            </button>
                        );
                    })}
                </div>

                <DropdownMenuSeparator className="my-2" />

                <DropdownMenuLabel className="flex items-center gap-1.5 px-1.5 py-1 text-xs font-medium text-muted-foreground">
                    <Palette className="size-3.5" />
                    Tema Warna
                </DropdownMenuLabel>
                <div className="grid grid-cols-2 gap-1.5 p-1">
                    {COLOR_THEME_OPTIONS.map((option) => {
                        const active = colorTheme === option.value;

                        return (
                            <button
                                key={option.value}
                                type="button"
                                onClick={() => updateColorTheme(option.value)}
                                className={cn(
                                    'flex items-center gap-2 rounded-md border px-2.5 py-2 text-left text-xs font-medium transition-colors',
                                    active
                                        ? 'border-primary bg-primary/10 text-foreground'
                                        : 'border-border/60 bg-background hover:bg-muted/60',
                                )}
                            >
                                <span
                                    className="size-3.5 shrink-0 rounded-full border border-black/15"
                                    style={{ backgroundColor: option.swatch }}
                                />
                                <span className="flex-1 truncate">
                                    {option.label}
                                </span>
                                {active && (
                                    <Check className="size-3.5 shrink-0 text-primary" />
                                )}
                            </button>
                        );
                    })}
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
