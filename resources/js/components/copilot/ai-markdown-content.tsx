import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface AiMarkdownContentProps {
    content: string;
    className?: string;
}

function renderInline(text: string): ReactNode[] {
    const nodes: ReactNode[] = [];
    const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = tokenRegex.exec(text)) !== null) {
        if (match.index > lastIndex) {
            nodes.push(text.slice(lastIndex, match.index));
        }

        const token = match[0];

        if (token.startsWith('**') && token.endsWith('**')) {
            nodes.push(
                <strong
                    key={`${match.index}-b`}
                    className="font-semibold text-foreground"
                >
                    {token.slice(2, -2)}
                </strong>,
            );
        } else if (token.startsWith('*') && token.endsWith('*')) {
            nodes.push(
                <em key={`${match.index}-i`} className="italic">
                    {token.slice(1, -1)}
                </em>,
            );
        } else if (token.startsWith('`') && token.endsWith('`')) {
            nodes.push(
                <code
                    key={`${match.index}-c`}
                    className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12px] break-words text-foreground [overflow-wrap:anywhere]"
                >
                    {token.slice(1, -1)}
                </code>,
            );
        }

        lastIndex = match.index + token.length;
    }

    if (lastIndex < text.length) {
        nodes.push(text.slice(lastIndex));
    }

    return nodes;
}

export function AiMarkdownContent({
    content,
    className,
}: AiMarkdownContentProps) {
    const lines = content.split('\n');
    const blocks: ReactNode[] = [];

    let i = 0;

    while (i < lines.length) {
        const line = lines[i].trimEnd();

        if (!line.trim()) {
            i++;
            continue;
        }

        if (/^[-*]\s+/.test(line.trim())) {
            const items: string[] = [];

            while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
                items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
                i++;
            }

            blocks.push(
                <ul
                    key={`ul-${i}`}
                    className="my-1.5 list-disc space-y-1 pl-5 first:mt-0 last:mb-0"
                >
                    {items.map((item, idx) => (
                        <li
                            key={idx}
                            className="leading-relaxed break-words [overflow-wrap:anywhere]"
                        >
                            {renderInline(item)}
                        </li>
                    ))}
                </ul>,
            );
            continue;
        }

        if (/^\d+\.\s+/.test(line.trim())) {
            const items: string[] = [];

            while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
                items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
                i++;
            }

            blocks.push(
                <ol
                    key={`ol-${i}`}
                    className="my-1.5 list-decimal space-y-1 pl-5 first:mt-0 last:mb-0"
                >
                    {items.map((item, idx) => (
                        <li
                            key={idx}
                            className="leading-relaxed break-words [overflow-wrap:anywhere]"
                        >
                            {renderInline(item)}
                        </li>
                    ))}
                </ol>,
            );
            continue;
        }

        if (line.startsWith('### ')) {
            blocks.push(
                <h3
                    key={`h3-${i}`}
                    className="mt-2.5 mb-1 text-sm font-semibold text-foreground first:mt-0"
                >
                    {renderInline(line.slice(4))}
                </h3>,
            );
            i++;
            continue;
        }

        if (line.startsWith('## ')) {
            blocks.push(
                <h2
                    key={`h2-${i}`}
                    className="mt-3 mb-1.5 text-[15px] font-bold tracking-tight text-foreground first:mt-0"
                >
                    {renderInline(line.slice(3))}
                </h2>,
            );
            i++;
            continue;
        }

        blocks.push(
            <p
                key={`p-${i}`}
                className="my-1.5 leading-relaxed break-words [overflow-wrap:anywhere] first:mt-0 last:mb-0"
            >
                {renderInline(line)}
            </p>,
        );
        i++;
    }

    return (
        <div
            className={cn(
                'max-w-full min-w-0 space-y-2 text-sm leading-relaxed break-words text-foreground [overflow-wrap:anywhere]',
                className,
            )}
        >
            {blocks}
        </div>
    );
}
