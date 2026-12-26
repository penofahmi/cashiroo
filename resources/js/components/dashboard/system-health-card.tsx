import { Database, MessageCircle, Server } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

export type SystemHealthInfo = {
    databaseDriver: string;
    whatsappDriver: string;
    whatsappStatus: string;
    whatsappConnected: boolean;
    phpVersion: string;
    laravelVersion: string;
    appEnv: string;
};

export function SystemHealthCard({ health }: { health: SystemHealthInfo }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <Server className="size-4 text-primary" />
                    Status Server &amp; Integrasi
                </CardTitle>
                <CardDescription>
                    Ringkasan environment lokal Cashiroo.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-muted-foreground">
                        <Database className="size-3.5" />
                        Database Driver
                    </span>
                    <Badge variant="secondary" className="font-mono uppercase">
                        {health.databaseDriver}
                    </Badge>
                </div>

                <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-muted-foreground">
                        <MessageCircle className="size-3.5" />
                        WhatsApp Gateway
                    </span>
                    <Badge
                        variant={
                            health.whatsappConnected ? 'outline' : 'destructive'
                        }
                    >
                        {health.whatsappDriver} · {health.whatsappStatus}
                    </Badge>
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Framework</span>
                    <span className="font-mono font-medium">
                        Laravel {health.laravelVersion}
                    </span>
                </div>

                <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Runtime PHP</span>
                    <span className="font-mono font-medium">
                        PHP {health.phpVersion}
                    </span>
                </div>

                <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Mode</span>
                    <Badge variant="outline" className="uppercase">
                        {health.appEnv}
                    </Badge>
                </div>
            </CardContent>
        </Card>
    );
}
