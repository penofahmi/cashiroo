import { Breadcrumbs } from '@/components/breadcrumbs';
import { AiCopilotTrigger } from '@/components/copilot/ai-copilot-panel';
import { HeaderGlobalSearch } from '@/components/header-global-search';
import { HeaderNotifications } from '@/components/header-notifications';
import { HeaderThemeToggle } from '@/components/header-theme-toggle';
import { HeaderUserMenu } from '@/components/header-user-menu';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    return (
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-sidebar-border/50 bg-background/95 px-4 backdrop-blur transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 supports-[backdrop-filter]:bg-background/80 md:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-2">
                <SidebarTrigger className="-ml-1 shrink-0" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>

            <div className="flex shrink-0 items-center justify-center px-1">
                <HeaderGlobalSearch />
            </div>

            <div className="flex flex-1 shrink-0 items-center justify-end gap-1 sm:gap-1.5">
                <AiCopilotTrigger />
                <HeaderNotifications />
                <HeaderThemeToggle />
                <Separator
                    orientation="vertical"
                    className="mx-1 hidden h-5 sm:block"
                />
                <HeaderUserMenu />
            </div>
        </header>
    );
}
