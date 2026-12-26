import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    Bell,
    CheckCheck,
    CheckCircle2,
    Info,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useCashiroo } from '@/hooks/use-cashiroo';
import type { OutletNotificationItem } from '@/types';

function levelIcon(level: string) {
    switch (level) {
        case 'success':
            return <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />;
        case 'warning':
            return <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />;
        default:
            return <Info className="mt-0.5 size-4 shrink-0 text-sky-500" />;
    }
}

export function HeaderNotifications() {
    const { notifications } = useCashiroo();

    const handleMarkAllRead = () => {
        router.post('/notifications/read-all', {}, { preserveScroll: true });
    };

    const handleNotificationClick = (item: OutletNotificationItem) => {
        const navigateAfter = () => {
            if (item.action_url) {
                router.visit(item.action_url);
            }
        };

        if (!item.read_at) {
            router.post(
                `/notifications/${item.id}/read`,
                {},
                {
                    preserveScroll: true,
                    onSuccess: navigateAfter,
                },
            );
        } else {
            navigateAfter();
        }
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="relative size-9"
                    aria-label="Notifikasi"
                >
                    <Bell className="size-4" />
                    {notifications.unreadCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                            {notifications.unreadCount > 9
                                ? '9+'
                                : notifications.unreadCount}
                        </span>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                className="w-80 p-0 sm:w-96"
            >
                <DropdownMenuLabel className="flex items-center justify-between px-3 py-2.5">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">Notifikasi</span>
                        {notifications.unreadCount > 0 && (
                            <Badge variant="secondary" className="text-[11px]">
                                {notifications.unreadCount} baru
                            </Badge>
                        )}
                    </div>
                    {notifications.unreadCount > 0 && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs text-muted-foreground"
                            onClick={handleMarkAllRead}
                        >
                            <CheckCheck className="mr-1 size-3.5" />
                            Tandai semua
                        </Button>
                    )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="m-0" />

                <div className="max-h-80 overflow-y-auto py-1">
                    {notifications.items.length === 0 ? (
                        <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                            Belum ada notifikasi untuk outlet ini.
                        </div>
                    ) : (
                        notifications.items.map((item) => (
                            <DropdownMenuItem
                                key={item.id}
                                onClick={() => handleNotificationClick(item)}
                                className="flex cursor-pointer items-start gap-2.5 rounded-none px-3 py-2.5 focus:bg-accent"
                            >
                                {levelIcon(item.level)}
                                <div className="min-w-0 flex-1 space-y-0.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="truncate text-xs font-semibold">
                                            {item.title}
                                        </p>
                                        {!item.read_at && (
                                            <span className="size-2 shrink-0 rounded-full bg-primary" />
                                        )}
                                    </div>
                                    <p className="line-clamp-2 text-xs text-muted-foreground">
                                        {item.body}
                                    </p>
                                    {item.created_at_human && (
                                        <p className="text-[11px] text-muted-foreground/80">
                                            {item.created_at_human}
                                        </p>
                                    )}
                                </div>
                            </DropdownMenuItem>
                        ))
                    )}
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
