import { Link } from '@inertiajs/react';
import {
    BarChart3,
    Blocks,
    Clock,
    LayoutGrid,
    Package,
    PackagePlus,
    ShieldCheck,
    ShoppingCart,
    Store,
    Users,
} from 'lucide-react';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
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

    if (currentOutlet && hasPermission('core.pos.access')) {
        coreNavItems.push({
            title: 'Kasir (POS)',
            href: '/pos',
            icon: ShoppingCart,
        });
    }

    if (currentOutlet && hasPermission('core.shifts.manage')) {
        coreNavItems.push({
            title: 'Shift & Kas',
            href: '/shifts',
            icon: Clock,
        });
    }

    if (currentOutlet && hasPermission('core.items.manage')) {
        coreNavItems.push(
            {
                title: 'Katalog Produk & Jasa',
                href: '/catalog',
                icon: Package,
            },
            {
                title: 'Pelanggan & Supplier',
                href: '/contacts',
                icon: Users,
            },
        );
    }

    if (currentOutlet && hasPermission('core.stock.manage')) {
        coreNavItems.push({
            title: 'Kulakan (Stok Masuk)',
            href: '/purchases',
            icon: PackagePlus,
        });
    }

    if (currentOutlet && hasPermission('core.reports.view')) {
        coreNavItems.push({
            title: 'Laporan & Backup',
            href: '/reports',
            icon: BarChart3,
        });
    }

    const adminNavItems: NavItem[] = [];

    if (!currentOutlet || hasPermission('core.outlets.manage')) {
        adminNavItems.push({
            title: 'Outlet & Unit Usaha',
            href: '/outlets',
            icon: Store,
        });
    }

    if (currentOutlet && hasPermission('core.modules.manage')) {
        adminNavItems.push({
            title: 'Modul Bidang',
            href: '/modules',
            icon: Blocks,
        });
    }

    if (currentOutlet && hasPermission('core.roles.manage')) {
        adminNavItems.push({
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

                {adminNavItems.length > 0 && (
                    <SidebarGroup className="px-2 py-0">
                        <SidebarGroupLabel>Administrasi</SidebarGroupLabel>
                        <SidebarMenu>
                            {adminNavItems.map((item) => (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={isCurrentUrl(item.href)}
                                        tooltip={{ children: item.title }}
                                    >
                                        <Link href={item.href} prefetch>
                                            {item.icon && <item.icon />}
                                            <span>{item.title}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroup>
                )}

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

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
