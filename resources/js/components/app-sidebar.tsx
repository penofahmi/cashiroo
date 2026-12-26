import { Link } from '@inertiajs/react';
import { Blocks, LayoutGrid, ShieldCheck, Store } from 'lucide-react';
import { NavMain } from '@/components/nav-main';
import { OutletSwitcher } from '@/components/outlet-switcher';
import { Badge } from '@/components/ui/badge';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCashiroo } from '@/hooks/use-cashiroo';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { resolveModuleIcon } from '@/lib/module-icons';
import { dashboard } from '@/routes';
import type { NavItem } from '@/types';

export function AppSidebar() {
    const { currentOutlet, moduleNavigation, hasPermission } = useCashiroo();
    const { isCurrentUrl } = useCurrentUrl();

    const coreNavItems: NavItem[] = [
        {
            title: 'Dashboard',
            href: dashboard(),
            icon: LayoutGrid,
        },
    ];

    if (!currentOutlet || hasPermission('core.outlets.manage')) {
        coreNavItems.push({
            title: 'Outlet & Unit Usaha',
            href: '/outlets',
            icon: Store,
        });
    }

    if (currentOutlet && hasPermission('core.modules.manage')) {
        coreNavItems.push({
            title: 'Modul Bidang',
            href: '/modules',
            icon: Blocks,
        });
    }

    if (currentOutlet && hasPermission('core.roles.manage')) {
        coreNavItems.push({
            title: 'Role & Hak Akses',
            href: '/roles',
            icon: ShieldCheck,
        });
    }

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <OutletSwitcher />
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={coreNavItems} />

                {moduleNavigation.map((group) => (
                    <SidebarGroup key={group.module_key} className="px-2 py-0">
                        <SidebarGroupLabel>
                            {group.module_name}
                        </SidebarGroupLabel>
                        <SidebarMenu>
                            {group.items.map((item) => {
                                const Icon = resolveModuleIcon(item.icon);

                                return (
                                    <SidebarMenuItem key={item.href}>
                                        <SidebarMenuButton
                                            asChild
                                            isActive={isCurrentUrl(item.href)}
                                            tooltip={{ children: item.title }}
                                        >
                                            <Link href={item.href} prefetch>
                                                <Icon />
                                                <span className="flex-1 truncate">
                                                    {item.title}
                                                </span>
                                                {item.badge && (
                                                    <Badge
                                                        variant="secondary"
                                                        className="ml-auto px-1.5 py-0 text-[10px] font-normal"
                                                    >
                                                        {item.badge}
                                                    </Badge>
                                                )}
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                );
                            })}
                        </SidebarMenu>
                    </SidebarGroup>
                ))}
            </SidebarContent>

            <SidebarFooter className="border-t border-sidebar-border/50 p-3 group-data-[collapsible=icon]:hidden">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-medium text-foreground/80">
                        Cashiroo Local
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                        Fase 0
                    </Badge>
                </div>
            </SidebarFooter>
        </Sidebar>
    );
}
