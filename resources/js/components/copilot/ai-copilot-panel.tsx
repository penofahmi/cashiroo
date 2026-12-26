import {
    Bot,
    Loader2,
    Maximize2,
    Minimize2,
    PanelRightClose,
    PanelRightOpen,
    RotateCcw,
    Send,
    Sparkles,
    User,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    AI_COPILOT_DEFAULT_WIDTH,
    useAiCopilot,
} from '@/components/copilot/ai-copilot-context';
import { AiMarkdownContent } from '@/components/copilot/ai-markdown-content';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCashiroo } from '@/hooks/use-cashiroo';
import { cn } from '@/lib/utils';

interface CopilotMessage {
    role: 'user' | 'assistant';
    content: string;
}

const MAX_PROMPT_LENGTH = 500;

const defaultQuickPrompts = [
    'Ringkas status outlet saat ini',
    'Rekomendasi modul bidang usaha',
    'Cara atur role kasir & mekanik',
    'Status WhatsApp Gateway',
    'Apa rencana Fase 1 berikutnya?',
];

function getCsrfToken(): string {
    return (
        document
            .querySelector('meta[name="csrf-token"]')
            ?.getAttribute('content') ?? ''
    );
}

export function AiCopilotTrigger() {
    const { open, toggleOpen } = useAiCopilot();

    return (
        <Button
            type="button"
            variant={open ? 'default' : 'outline'}
            size="sm"
            onClick={toggleOpen}
            title={open ? 'Tutup panel AI Copilot' : 'Buka panel AI Copilot'}
            aria-expanded={open}
            className={cn(
                'h-9 gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors',
                open
                    ? 'bg-primary text-primary-foreground shadow-xs hover:bg-primary/90'
                    : 'border-primary/25 bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary',
            )}
        >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">AI Copilot</span>
            {open ? (
                <PanelRightClose className="hidden h-3.5 w-3.5 opacity-85 lg:inline" />
            ) : (
                <PanelRightOpen className="hidden h-3.5 w-3.5 opacity-75 lg:inline" />
            )}
        </Button>
    );
}

export function AiCopilotPanel() {
    const {
        open,
        setOpen,
        effectiveWidth,
        setWidth,
        isResizing,
        setIsResizing,
        isMobile,
        toggleWideMode,
        isWideMode,
    } = useAiCopilot();

    const { currentOutlet, businessTypes } = useCashiroo();

    const outletBadge = currentOutlet
        ? (businessTypes[currentOutlet.business_type]?.label ??
          currentOutlet.business_type)
        : 'Lokal';

    const welcomeMessage: CopilotMessage = {
        role: 'assistant',
        content: currentOutlet
            ? `Halo! Saya **Cashiroo AI Copilot** (*mode lokal offline-ready*) untuk **${currentOutlet.name}**. Tanyakan status outlet, rekomendasi modul Kelontong/F&B/Bengkel, pengaturan role RBAC, atau status WhatsApp Gateway.`
            : 'Halo! Saya **Cashiroo AI Copilot** (*mode lokal offline-ready*). Tanyakan rekomendasi modul usaha, pengaturan outlet, role RBAC, atau rencana Fase 1–5.',
    };

    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [quickPrompts, setQuickPrompts] =
        useState<string[]>(defaultQuickPrompts);
    const [messages, setMessages] = useState<CopilotMessage[]>([
        welcomeMessage,
    ]);

    const bottomRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (!open) {
            return;
        }

        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [open, messages, loading]);

    useEffect(() => {
        if (!open) {
            return;
        }

        const timer = setTimeout(() => textareaRef.current?.focus(), 140);

        return () => clearTimeout(timer);
    }, [open]);

    useEffect(() => {
        const el = textareaRef.current;

        if (!el) {
            return;
        }

        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
    }, [input, open]);

    useEffect(() => {
        if (!open || !isMobile) {
            return;
        }

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setOpen(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, isMobile, setOpen]);

    const sendQuestion = async (text: string) => {
        const trimmed = text.trim();

        if (!trimmed || loading) {
            return;
        }

        setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
        setInput('');
        setLoading(true);

        try {
            const response = await fetch('/copilot/ask', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({ prompt: trimmed }),
            });

            if (!response.ok) {
                throw new Error('Request failed');
            }

            const data = (await response.json()) as {
                reply?: string;
                suggestions?: string[];
            };

            setMessages((prev) => [
                ...prev,
                {
                    role: 'assistant',
                    content:
                        data.reply ||
                        'Maaf, saya tidak menerima respons dari AI Copilot.',
                },
            ]);

            if (data.suggestions && data.suggestions.length > 0) {
                setQuickPrompts(data.suggestions);
            }
        } catch {
            setMessages((prev) => [
                ...prev,
                {
                    role: 'assistant',
                    content:
                        'Gagal menghubungi AI Copilot. Silakan coba beberapa saat lagi.',
                },
            ]);
        } finally {
            setLoading(false);
            setTimeout(() => textareaRef.current?.focus(), 60);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        void sendQuestion(input);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            void sendQuestion(input);
        }
    };

    const handleReset = () => {
        setMessages([welcomeMessage]);
        setInput('');
        textareaRef.current?.focus();
    };

    const handleResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsResizing(true);
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'col-resize';

        const handlePointerMove = (moveEvent: PointerEvent) => {
            const nextWidth = window.innerWidth - moveEvent.clientX - 8;
            setWidth(nextWidth);
        };

        const handlePointerUp = () => {
            setIsResizing(false);
            document.body.style.userSelect = '';
            document.body.style.cursor = '';
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerup', handlePointerUp);
            window.removeEventListener('pointercancel', handlePointerUp);
        };

        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('pointerup', handlePointerUp);
        window.addEventListener('pointercancel', handlePointerUp);
    };

    const panelBody = (
        <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-card text-card-foreground">
            {/* Header ala Antigravity IDE */}
            <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border bg-muted/35 px-3.5 group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
                <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                        <Sparkles className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                            <h3 className="truncate text-sm font-bold text-foreground">
                                AI Copilot
                            </h3>
                            <Badge
                                variant="secondary"
                                className="shrink-0 text-[11px]"
                            >
                                {outletBadge}
                            </Badge>
                        </div>
                        <p className="truncate text-[11px] text-muted-foreground">
                            {currentOutlet?.name ?? 'Asisten modular lokal'}
                        </p>
                    </div>
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                    {!isMobile && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={toggleWideMode}
                            title={
                                isWideMode
                                    ? 'Kecilkan panel AI Copilot'
                                    : 'Lebarkan panel AI Copilot'
                            }
                            aria-label={
                                isWideMode ? 'Kecilkan panel' : 'Lebarkan panel'
                            }
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        >
                            {isWideMode ? (
                                <Minimize2 className="h-3.5 w-3.5" />
                            ) : (
                                <Maximize2 className="h-3.5 w-3.5" />
                            )}
                        </Button>
                    )}
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={handleReset}
                        title="Mulai percakapan baru"
                        aria-label="Mulai percakapan baru"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                    >
                        <RotateCcw className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setOpen(false)}
                        title="Tutup AI Copilot"
                        aria-label="Tutup AI Copilot"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {/* Area Percakapan */}
            <div className="min-h-0 min-w-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto px-3.5 py-4">
                {messages.map((msg, idx) => {
                    const isUser = msg.role === 'user';

                    if (isUser) {
                        return (
                            <div
                                key={idx}
                                className="flex min-w-0 justify-end gap-2"
                            >
                                <div className="max-w-[88%] min-w-0 overflow-hidden rounded-2xl rounded-tr-xs bg-primary px-3.5 py-2.5 text-sm leading-relaxed text-primary-foreground shadow-2xs">
                                    <p className="break-words whitespace-pre-wrap [overflow-wrap:anywhere]">
                                        {msg.content}
                                    </p>
                                </div>
                                <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                                    <User className="h-3.5 w-3.5" />
                                </div>
                            </div>
                        );
                    }

                    return (
                        <div key={idx} className="min-w-0 space-y-1.5">
                            <div className="flex items-center gap-1.5">
                                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                                    <Bot className="h-3.5 w-3.5" />
                                </div>
                                <span className="text-xs font-semibold text-foreground/80">
                                    AI Copilot
                                </span>
                            </div>
                            <div className="max-w-full min-w-0 overflow-hidden rounded-2xl rounded-tl-xs border border-border/80 bg-muted/35 px-3.5 py-2.5 shadow-2xs">
                                <AiMarkdownContent content={msg.content} />
                            </div>
                        </div>
                    );
                })}

                {loading && (
                    <div className="min-w-0 space-y-1.5">
                        <div className="flex items-center gap-1.5">
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            </div>
                            <span className="text-xs font-semibold text-foreground/80">
                                AI Copilot
                            </span>
                        </div>
                        <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-xs border border-border/80 bg-muted/35 px-3.5 py-2 text-xs text-muted-foreground">
                            <span>Menganalisis konteks outlet...</span>
                        </div>
                    </div>
                )}

                {messages.length === 1 && !loading && (
                    <div className="space-y-2 pt-1">
                        <p className="text-xs font-medium text-muted-foreground">
                            Contoh pertanyaan cepat:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {quickPrompts.map((q) => (
                                <button
                                    key={q}
                                    type="button"
                                    onClick={() => void sendQuestion(q)}
                                    className="cursor-pointer rounded-xl border border-border bg-background px-3 py-1.5 text-left text-xs leading-snug text-foreground transition-colors hover:border-primary/50 hover:bg-primary/5"
                                >
                                    {q}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                <div ref={bottomRef} />
            </div>

            {/* Input Composer Multi-Baris */}
            <form
                onSubmit={handleSubmit}
                className="shrink-0 border-t border-border bg-muted/20 p-3"
            >
                <div className="flex items-end gap-2 rounded-xl border border-input bg-background px-2.5 py-2 shadow-2xs transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
                    <textarea
                        ref={textareaRef}
                        rows={1}
                        maxLength={MAX_PROMPT_LENGTH}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        disabled={loading}
                        placeholder="Tanya status outlet, modul usaha, role, atau WA..."
                        className="max-h-40 min-h-[36px] flex-1 resize-none overflow-y-auto bg-transparent py-1.5 text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-60"
                    />
                    <Button
                        type="submit"
                        size="icon"
                        disabled={loading || !input.trim()}
                        className="h-9 w-9 shrink-0 rounded-lg"
                        aria-label="Kirim pertanyaan"
                    >
                        {loading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Send className="h-4 w-4" />
                        )}
                    </Button>
                </div>
                {input.length > MAX_PROMPT_LENGTH * 0.7 && (
                    <div className="mt-1.5 flex items-center justify-end px-1 text-[11px] text-muted-foreground">
                        <span
                            className={cn(
                                'font-mono',
                                input.length >= MAX_PROMPT_LENGTH
                                    ? 'font-semibold text-destructive'
                                    : '',
                            )}
                        >
                            {input.length}/{MAX_PROMPT_LENGTH}
                        </span>
                    </div>
                )}
            </form>
        </div>
    );

    if (isMobile) {
        if (!open || typeof document === 'undefined') {
            return null;
        }

        return createPortal(
            <div className="fixed inset-0 z-[130] flex justify-end">
                <div
                    onClick={() => setOpen(false)}
                    className="absolute inset-0 bg-black/45 backdrop-blur-xs"
                />
                <div className="relative z-10 flex h-dvh w-full max-w-md flex-col border-l border-border bg-card shadow-2xl">
                    {panelBody}
                </div>
            </div>,
            document.body,
        );
    }

    return (
        <aside
            aria-label="AI Copilot Panel"
            aria-hidden={!open}
            style={{ width: open ? `${effectiveWidth}px` : '0px' }}
            className={cn(
                'sticky top-2 z-20 my-2 hidden h-[calc(100svh-1rem)] shrink-0 overflow-hidden rounded-xl bg-card md:flex',
                open
                    ? 'mr-2 border border-border shadow-sm'
                    : 'pointer-events-none mr-0 border-0 shadow-none',
                isResizing
                    ? 'transition-none'
                    : 'transition-[width,margin] duration-200 ease-out',
            )}
        >
            {open && (
                <div
                    role="separator"
                    aria-orientation="vertical"
                    aria-label="Ubah lebar panel AI Copilot"
                    title="Seret untuk ubah lebar · Klik ganda untuk reset"
                    onPointerDown={handleResizePointerDown}
                    onDoubleClick={() => setWidth(AI_COPILOT_DEFAULT_WIDTH)}
                    className={cn(
                        'group/resize absolute inset-y-0 left-0 z-30 flex w-1.5 cursor-col-resize items-center justify-center transition-colors',
                        isResizing ? 'bg-primary/45' : 'hover:bg-primary/35',
                    )}
                >
                    <div
                        className={cn(
                            'h-10 w-0.5 rounded-full transition-colors',
                            isResizing
                                ? 'bg-primary'
                                : 'bg-transparent group-hover/resize:bg-primary/80',
                        )}
                    />
                </div>
            )}

            <div
                style={{ width: `${effectiveWidth}px` }}
                className="flex h-full min-w-0 shrink-0 flex-col overflow-hidden"
            >
                {panelBody}
            </div>
        </aside>
    );
}
