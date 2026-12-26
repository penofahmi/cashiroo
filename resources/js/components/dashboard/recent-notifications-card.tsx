import { Link } from '@inertiajs/react';
import { Bell } from 'lucide-react';
import { NotificationLevelIcon } from '@/components/common/notification-level-icon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import type { OutletNotificationItem } from '@/types';

export function RecentNotificationsCard({
    notifications,
}: {
    notifications: OutletNotificationItem[];
}) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <Bell className="size-4 text-primary" />
                    Aktivitas &amp; Notifikasi Terbaru
                </CardTitle>
                <CardDescription>
                    Catatan perubahan modul, outlet, dan status sistem terakhir.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {notifications.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
                        Belum ada notifikasi aktivitas terbaru.
                    </div>
                ) : (
                    <div className="space-y-2.5">
                        {notifications.map((item) => (
                            <div
                                key={item.id}
                                className="flex items-start justify-between gap-3 rounded-lg border p-3"
                            >
                                <div className="flex items-start gap-2.5">
                                    <NotificationLevelIcon level={item.level} />
                                    <div className="space-y-0.5">
                                        <div className="flex items-center gap-2">
                                            <p className="text-sm font-medium">
                                                {item.title}
                                            </p>
                                            {!item.read_at && (
                                                <Badge
                                                    variant="secondary"
                                                    className="px-1.5 py-0 text-[10px]"
                                                >
                                                    Baru
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            {item.body}
                                        </p>
                                        {item.created_at_human && (
                                            <p className="text-[11px] text-muted-foreground/80">
                                                {item.created_at_human}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {item.action_url && (
                                    <Button
                                        asChild
                                        variant="ghost"
                                        size="sm"
                                        className="shrink-0"
                                    >
                                        <Link href={item.action_url}>Buka</Link>
                                    </Button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
