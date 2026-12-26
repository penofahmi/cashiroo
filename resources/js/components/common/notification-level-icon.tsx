import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';

export function NotificationLevelIcon({ level }: { level: string }) {
    switch (level) {
        case 'success':
            return (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
            );
        case 'warning':
            return (
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />
            );
        default:
            return <Info className="mt-0.5 size-4 shrink-0 text-sky-500" />;
    }
}
