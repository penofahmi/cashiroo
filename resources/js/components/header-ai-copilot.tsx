import { Bot, Loader2, Send, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { useCashiroo } from '@/hooks/use-cashiroo';

type CopilotMessage = {
    id: string;
    role: 'assistant' | 'user';
    content: string;
};

const defaultSuggestions = [
    'Ringkas status outlet saat ini',
    'Rekomendasi modul bidang usaha',
    'Cara atur role kasir & mekanik',
    'Status WhatsApp Gateway',
    'Apa rencana Fase 1 berikutnya?',
];

export function openCashirooCopilot() {
    window.dispatchEvent(new CustomEvent('cashiroo:open-copilot'));
}

function getCsrfToken(): string {
    return (
        document
            .querySelector('meta[name="csrf-token"]')
            ?.getAttribute('content') ?? ''
    );
}

export function HeaderAiCopilot() {
    const { currentOutlet } = useCashiroo();
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [suggestions, setSuggestions] =
        useState<string[]>(defaultSuggestions);
    const [messages, setMessages] = useState<CopilotMessage[]>([
        {
            id: 'welcome',
            role: 'assistant',
            content:
                'Halo! Saya Cashiroo AI Copilot (mode lokal offline-ready). Tanyakan ringkasan outlet aktif, rekomendasi modul usaha, pengaturan role, atau status WhatsApp Gateway.',
        },
    ]);

    const bottomRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const handleOpen = () => setOpen(true);
        window.addEventListener('cashiroo:open-copilot', handleOpen);

        return () =>
            window.removeEventListener('cashiroo:open-copilot', handleOpen);
    }, []);

    useEffect(() => {
        if (open) {
            bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, open]);

    const sendPrompt = async (promptText: string) => {
        const trimmed = promptText.trim();

        if (!trimmed || loading) {
            return;
        }

        const userMessage: CopilotMessage = {
            id: `u-${Date.now()}`,
            role: 'user',
            content: trimmed,
        };

        setMessages((prev) => [...prev, userMessage]);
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
                throw new Error('Gagal menghubungi AI Copilot');
            }

            const data = (await response.json()) as {
                reply: string;
                suggestions?: string[];
            };

            setMessages((prev) => [
                ...prev,
                {
                    id: `a-${Date.now()}`,
                    role: 'assistant',
                    content: data.reply,
                },
            ]);

            if (data.suggestions && data.suggestions.length > 0) {
                setSuggestions(data.suggestions);
            }
        } catch {
            setMessages((prev) => [
                ...prev,
                {
                    id: `e-${Date.now()}`,
                    role: 'assistant',
                    content:
                        'Maaf, terjadi kendala saat memproses permintaan. Silakan coba beberapa saat lagi.',
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        void sendPrompt(input);
    };

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <Button
                    variant="outline"
                    size="sm"
                    className="h-9 gap-1.5 px-2.5 sm:px-3"
                >
                    <Sparkles className="size-4 text-primary" />
                    <span className="hidden sm:inline">AI Copilot</span>
                </Button>
            </SheetTrigger>
            <SheetContent
                side="right"
                className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
            >
                <SheetHeader className="border-b px-4 py-3.5 text-left">
                    <div className="flex items-center gap-2.5 pr-6">
                        <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Bot className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <SheetTitle className="flex items-center gap-2 text-sm">
                                Cashiroo AI Copilot
                                <Badge
                                    variant="secondary"
                                    className="text-[10px] font-normal"
                                >
                                    Lokal
                                </Badge>
                            </SheetTitle>
                            <SheetDescription className="truncate text-xs">
                                Konteks:{' '}
                                {currentOutlet?.name ?? 'Belum ada outlet'}
                            </SheetDescription>
                        </div>
                    </div>
                </SheetHeader>

                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                    {messages.map((message) => (
                        <div
                            key={message.id}
                            className={`flex ${
                                message.role === 'user'
                                    ? 'justify-end'
                                    : 'justify-start'
                            }`}
                        >
                            <div
                                className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                                    message.role === 'user'
                                        ? 'bg-primary text-primary-foreground'
                                        : 'border bg-muted/50 text-foreground'
                                }`}
                            >
                                {message.content}
                            </div>
                        </div>
                    ))}

                    {loading && (
                        <div className="flex justify-start">
                            <div className="flex items-center gap-2 rounded-xl border bg-muted/50 px-3.5 py-2 text-xs text-muted-foreground">
                                <Loader2 className="size-3.5 animate-spin" />
                                Menganalisis konteks outlet...
                            </div>
                        </div>
                    )}

                    <div ref={bottomRef} />
                </div>

                <div className="space-y-2.5 border-t bg-background p-3">
                    <div className="flex flex-wrap gap-1.5">
                        {suggestions.slice(0, 4).map((suggestion) => (
                            <button
                                key={suggestion}
                                type="button"
                                disabled={loading}
                                onClick={() => void sendPrompt(suggestion)}
                                className="rounded-full border bg-muted/40 px-2.5 py-1 text-[11px] text-muted-foreground transition hover:border-primary/40 hover:text-foreground disabled:opacity-50"
                            >
                                {suggestion}
                            </button>
                        ))}
                    </div>

                    <form onSubmit={handleSubmit} className="flex gap-2">
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Tanya soal outlet, modul, atau role..."
                            className="h-9 text-sm"
                            disabled={loading}
                        />
                        <Button
                            type="submit"
                            size="icon"
                            className="size-9 shrink-0"
                            disabled={loading || !input.trim()}
                            aria-label="Kirim pesan"
                        >
                            <Send className="size-4" />
                        </Button>
                    </form>
                </div>
            </SheetContent>
        </Sheet>
    );
}
