import { useSyncExternalStore } from 'react';

export type ResolvedAppearance = 'light' | 'dark';
export type Appearance = ResolvedAppearance | 'system';

export type ColorTheme =
    | 'zinc'
    | 'gold'
    | 'emerald'
    | 'ocean'
    | 'violet'
    | 'rose';

export interface ColorThemeOption {
    value: ColorTheme;
    label: string;
    swatch: string;
}

export const COLOR_THEME_OPTIONS: ColorThemeOption[] = [
    { value: 'gold', label: 'Cashiroo Emas', swatch: '#d99b1c' },
    { value: 'zinc', label: 'Monokrom', swatch: '#3f3f46' },
    { value: 'emerald', label: 'Hijau Zamrud', swatch: '#10b981' },
    { value: 'ocean', label: 'Biru Samudra', swatch: '#2563eb' },
    { value: 'violet', label: 'Ungu Royal', swatch: '#7c3aed' },
    { value: 'rose', label: 'Merah Mawar', swatch: '#e11d48' },
];

export type UseAppearanceReturn = {
    readonly appearance: Appearance;
    readonly resolvedAppearance: ResolvedAppearance;
    readonly colorTheme: ColorTheme;
    readonly updateAppearance: (mode: Appearance) => void;
    readonly updateColorTheme: (theme: ColorTheme) => void;
};

const listeners = new Set<() => void>();
let currentAppearance: Appearance = 'system';
let currentColorTheme: ColorTheme = 'zinc';

const VALID_COLOR_THEMES = new Set<ColorTheme>([
    'zinc',
    'gold',
    'emerald',
    'ocean',
    'violet',
    'rose',
]);

const prefersDark = (): boolean => {
    if (typeof window === 'undefined') {
        return false;
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

const setCookie = (name: string, value: string, days = 365): void => {
    if (typeof document === 'undefined') {
        return;
    }

    const maxAge = days * 24 * 60 * 60;
    document.cookie = `${name}=${value};path=/;max-age=${maxAge};SameSite=Lax`;
};

const getStoredAppearance = (): Appearance => {
    if (typeof window === 'undefined') {
        return 'system';
    }

    return (localStorage.getItem('appearance') as Appearance) || 'system';
};

const getStoredColorTheme = (): ColorTheme => {
    if (typeof window === 'undefined') {
        return 'zinc';
    }

    const saved = localStorage.getItem('cashiroo-color-theme') as ColorTheme;

    return saved && VALID_COLOR_THEMES.has(saved) ? saved : 'zinc';
};

const isDarkMode = (appearance: Appearance): boolean => {
    return appearance === 'dark' || (appearance === 'system' && prefersDark());
};

const applyTheme = (appearance: Appearance): void => {
    if (typeof document === 'undefined') {
        return;
    }

    const isDark = isDarkMode(appearance);

    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
};

const applyColorTheme = (theme: ColorTheme): void => {
    if (typeof document === 'undefined') {
        return;
    }

    if (theme === 'zinc') {
        delete document.documentElement.dataset.theme;
    } else {
        document.documentElement.dataset.theme = theme;
    }
};

const subscribe = (callback: () => void) => {
    listeners.add(callback);

    return () => listeners.delete(callback);
};

const notify = (): void => listeners.forEach((listener) => listener());

const mediaQuery = (): MediaQueryList | null => {
    if (typeof window === 'undefined') {
        return null;
    }

    return window.matchMedia('(prefers-color-scheme: dark)');
};

const handleSystemThemeChange = (): void => applyTheme(currentAppearance);

export function initializeTheme(): void {
    if (typeof window === 'undefined') {
        return;
    }

    if (!localStorage.getItem('appearance')) {
        localStorage.setItem('appearance', 'system');
        setCookie('appearance', 'system');
    }

    currentAppearance = getStoredAppearance();
    currentColorTheme = getStoredColorTheme();
    applyTheme(currentAppearance);
    applyColorTheme(currentColorTheme);

    mediaQuery()?.addEventListener('change', handleSystemThemeChange);
}

export function useAppearance(): UseAppearanceReturn {
    const appearance: Appearance = useSyncExternalStore(
        subscribe,
        () => currentAppearance,
        () => 'system',
    );

    const colorTheme: ColorTheme = useSyncExternalStore(
        subscribe,
        () => currentColorTheme,
        () => 'zinc',
    );

    const resolvedAppearance: ResolvedAppearance = isDarkMode(appearance)
        ? 'dark'
        : 'light';

    const updateAppearance = (mode: Appearance): void => {
        currentAppearance = mode;

        localStorage.setItem('appearance', mode);
        setCookie('appearance', mode);

        applyTheme(mode);
        notify();
    };

    const updateColorTheme = (theme: ColorTheme): void => {
        currentColorTheme = theme;

        localStorage.setItem('cashiroo-color-theme', theme);
        setCookie('cashiroo-color-theme', theme);

        applyColorTheme(theme);
        notify();
    };

    return {
        appearance,
        resolvedAppearance,
        colorTheme,
        updateAppearance,
        updateColorTheme,
    } as const;
}
