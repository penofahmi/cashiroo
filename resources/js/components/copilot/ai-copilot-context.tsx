import type { ReactNode } from 'react';
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';

import { useIsMobile } from '@/hooks/use-mobile';

const WIDTH_STORAGE_KEY = 'cashiroo_ai_copilot_panel_width';
const OPEN_STORAGE_KEY = 'cashiroo_ai_copilot_panel_open';

export const AI_COPILOT_DEFAULT_WIDTH = 420;
export const AI_COPILOT_WIDE_WIDTH = 560;
export const AI_COPILOT_MIN_WIDTH = 340;
export const AI_COPILOT_MAX_WIDTH = 720;

interface AiCopilotContextValue {
    open: boolean;
    setOpen: (open: boolean) => void;
    toggleOpen: () => void;
    width: number;
    effectiveWidth: number;
    setWidth: (width: number) => void;
    isResizing: boolean;
    setIsResizing: (resizing: boolean) => void;
    isMobile: boolean;
    isDockedOpen: boolean;
    toggleWideMode: () => void;
    isWideMode: boolean;
}

const AiCopilotContext = createContext<AiCopilotContextValue | null>(null);

function clampWidth(nextWidth: number, viewportWidth?: number): number {
    const maxByViewport = viewportWidth
        ? Math.max(
              AI_COPILOT_MIN_WIDTH,
              Math.min(AI_COPILOT_MAX_WIDTH, Math.floor(viewportWidth * 0.5)),
          )
        : AI_COPILOT_MAX_WIDTH;

    return Math.max(
        AI_COPILOT_MIN_WIDTH,
        Math.min(maxByViewport, Math.round(nextWidth)),
    );
}

export function AiCopilotProvider({ children }: { children: ReactNode }) {
    const isMobile = useIsMobile();

    const [viewportWidth, setViewportWidth] = useState<number>(() =>
        typeof window !== 'undefined' ? window.innerWidth : 1280,
    );

    const [open, setOpenState] = useState<boolean>(() => {
        if (typeof window === 'undefined') {
            return false;
        }

        try {
            return window.sessionStorage.getItem(OPEN_STORAGE_KEY) === 'true';
        } catch {
            return false;
        }
    });

    const [width, setWidthState] = useState<number>(() => {
        if (typeof window === 'undefined') {
            return AI_COPILOT_DEFAULT_WIDTH;
        }

        try {
            const saved = Number(
                window.localStorage.getItem(WIDTH_STORAGE_KEY),
            );

            if (Number.isFinite(saved) && saved >= AI_COPILOT_MIN_WIDTH) {
                return clampWidth(saved, window.innerWidth);
            }
        } catch {
            // ignore storage errors
        }

        return AI_COPILOT_DEFAULT_WIDTH;
    });

    const [isResizing, setIsResizing] = useState(false);

    useEffect(() => {
        const handleResize = () => {
            setViewportWidth(window.innerWidth);
        };
        window.addEventListener('resize', handleResize);

        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const setOpen = useCallback((next: boolean) => {
        setOpenState(next);

        try {
            window.sessionStorage.setItem(OPEN_STORAGE_KEY, String(next));
        } catch {
            // ignore storage errors
        }
    }, []);

    const toggleOpen = useCallback(() => {
        setOpenState((prev) => {
            const next = !prev;

            try {
                window.sessionStorage.setItem(OPEN_STORAGE_KEY, String(next));
            } catch {
                // ignore storage errors
            }

            return next;
        });
    }, []);

    const setWidth = useCallback(
        (nextWidth: number) => {
            const clamped = clampWidth(nextWidth, viewportWidth);
            setWidthState(clamped);

            try {
                window.localStorage.setItem(WIDTH_STORAGE_KEY, String(clamped));
            } catch {
                // ignore storage errors
            }
        },
        [viewportWidth],
    );

    const effectiveWidth = useMemo(
        () => clampWidth(width, viewportWidth),
        [width, viewportWidth],
    );

    const isWideMode = effectiveWidth >= AI_COPILOT_WIDE_WIDTH - 20;

    const toggleWideMode = useCallback(() => {
        setWidth(isWideMode ? AI_COPILOT_DEFAULT_WIDTH : AI_COPILOT_WIDE_WIDTH);
    }, [isWideMode, setWidth]);

    const isDockedOpen = open && !isMobile;

    const value = useMemo<AiCopilotContextValue>(
        () => ({
            open,
            setOpen,
            toggleOpen,
            width,
            effectiveWidth,
            setWidth,
            isResizing,
            setIsResizing,
            isMobile,
            isDockedOpen,
            toggleWideMode,
            isWideMode,
        }),
        [
            open,
            setOpen,
            toggleOpen,
            width,
            effectiveWidth,
            setWidth,
            isResizing,
            isMobile,
            isDockedOpen,
            toggleWideMode,
            isWideMode,
        ],
    );

    return (
        <AiCopilotContext.Provider value={value}>
            {children}
        </AiCopilotContext.Provider>
    );
}

export function useAiCopilot(): AiCopilotContextValue {
    const ctx = useContext(AiCopilotContext);

    if (!ctx) {
        throw new Error(
            'useAiCopilot must be used within an AiCopilotProvider.',
        );
    }

    return ctx;
}
