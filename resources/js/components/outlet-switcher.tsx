import { Link, router } from '@inertiajs/react';
import { Check, ChevronsUpDown, Plus, Store } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from '@/components/ui/sidebar';
import { useCashiroo } from '@/hooks/use-cashiroo';

export function OutletSwitcher() {
    const { isMobile } = useSidebar();
    const { currentOutlet, outlets, businessTypes, hasPermission } =
        useCashiroo();

    const handleSwitch = (outletId: number) => {
        if (currentOutlet?.id === outletId) {
            return;
        }

        router.post(
            '/outlets/switch',
            { outlet_id: outletId },
            { preserveScroll: true },
        );
    };

    const currentTypeLabel = currentOutlet
        ? (businessTypes[currentOutlet.business_type]?.label ??
          currentOutlet.business_type)
        : 'Belum ada outlet';

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <SidebarMenuButton
                            size="lg"
                            className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                        >
                            <div className="flex aspect-square size-8 items-center justify-center rounded-lg border bg-background p-1">
                                <AppLogoIcon className="size-6" />
                            </div>
                            <div className="grid flex-1 text-left text-sm leading-tight">
                                <span className="truncate font-semibold">
                                    {currentOutlet?.name ?? 'Cashiroo'}
                                </span>
                                <span className="truncate text-xs text-muted-foreground">
                                    {currentTypeLabel}
                                </span>
                            </div>
                            <ChevronsUpDown className="ml-auto size-4" />
                        </SidebarMenuButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        className="w-(--radix-dropdown-menu-trigger-width) min-w-60 rounded-lg"
                        align="start"
                        side={isMobile ? 'bottom' : 'right'}
                        sideOffset={4}
                    >
                        <DropdownMenuLabel className="text-xs text-muted-foreground">
                            Unit Usaha / Outlet
                        </DropdownMenuLabel>
                        {outlets.length === 0 ? (
                            <DropdownMenuItem disabled>
                                Belum ada outlet terdaftar
                            </DropdownMenuItem>
                        ) : (
                            outlets.map((outlet) => (
                                <DropdownMenuItem
                                    key={outlet.id}
                                    onClick={() => handleSwitch(outlet.id)}
                                    className="cursor-pointer gap-2 p-2"
                                >
                                    <div className="flex size-6 items-center justify-center rounded-sm border">
                                        <Store className="size-3.5 shrink-0" />
                                    </div>
                                    <div className="flex min-w-0 flex-1 flex-col">
                                        <span className="truncate font-medium">
                                            {outlet.name}
                                        </span>
                                        <span className="truncate text-xs text-muted-foreground">
                                            {businessTypes[outlet.business_type]
                                                ?.label ?? outlet.business_type}
                                        </span>
                                    </div>
                                    {currentOutlet?.id === outlet.id && (
                                        <Check className="size-4 text-primary" />
                                    )}
                                </DropdownMenuItem>
                            ))
                        )}
                        {(!currentOutlet ||
                            hasPermission('core.outlets.manage')) && (
                            <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild>
                                    <Link
                                        href="/outlets"
                                        className="flex cursor-pointer items-center gap-2 p-2"
                                    >
                                        <div className="flex size-6 items-center justify-center rounded-md border bg-background">
                                            <Plus className="size-4" />
                                        </div>
                                        <span className="font-medium text-muted-foreground">
                                            Kelola / Tambah Outlet
                                        </span>
                                    </Link>
                                </DropdownMenuItem>
                            </>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
