import { CheckCircle2, Pencil, Store, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import type {
    BusinessTypeOption,
    ModuleDefinition,
    OutletDetail,
} from '@/types';

export function OutletCard({
    outlet,
    isCurrent,
    modules,
    businessTypes,
    onEdit,
    onSwitch,
}: {
    outlet: OutletDetail;
    isCurrent: boolean;
    modules: ModuleDefinition[];
    businessTypes: Record<string, BusinessTypeOption>;
    onEdit: (outlet: OutletDetail) => void;
    onSwitch: (outletId: number) => void;
}) {
    return (
        <Card className={isCurrent ? 'border-primary/60' : undefined}>
            <CardHeader>
                <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                        <div className="flex size-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                            <Store className="size-4" />
                        </div>
                        <div>
                            <CardTitle className="text-base">
                                {outlet.name}
                            </CardTitle>
                            <CardDescription>
                                {businessTypes[outlet.business_type]?.label ??
                                    outlet.business_type}
                            </CardDescription>
                        </div>
                    </div>
                    {isCurrent && (
                        <Badge>
                            <CheckCircle2 className="mr-1 size-3" />
                            Aktif
                        </Badge>
                    )}
                </div>
            </CardHeader>

            <CardContent className="space-y-3 text-sm">
                <div className="space-y-1 text-xs text-muted-foreground">
                    <p>Kode: {outlet.code}</p>
                    {outlet.phone && <p>WA/Telp: {outlet.phone}</p>}
                    {outlet.address && <p>{outlet.address}</p>}
                </div>

                <div className="flex flex-wrap gap-1.5">
                    {outlet.enabled_modules.length === 0 ? (
                        <Badge variant="outline">Core POS saja</Badge>
                    ) : (
                        outlet.enabled_modules.map((key) => {
                            const moduleInfo = modules.find(
                                (m) => m.key === key,
                            );

                            return (
                                <Badge key={key} variant="secondary">
                                    {moduleInfo?.name ?? key}
                                </Badge>
                            );
                        })
                    )}
                </div>

                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Users className="size-3.5" />
                    <span>{outlet.users_count} pengguna terdaftar</span>
                </div>
            </CardContent>

            <CardFooter className="flex justify-between gap-2">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onEdit(outlet)}
                >
                    <Pencil className="mr-1.5 size-3.5" />
                    Edit
                </Button>

                {!isCurrent && (
                    <Button size="sm" onClick={() => onSwitch(outlet.id)}>
                        Gunakan Outlet Ini
                    </Button>
                )}
            </CardFooter>
        </Card>
    );
}
