import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { AiCopilotProvider } from '@/components/copilot/ai-copilot-context';
import { AiCopilotPanel } from '@/components/copilot/ai-copilot-panel';
import { useCashirooFlash } from '@/hooks/use-cashiroo';
import type { AppLayoutProps } from '@/types';

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
}: AppLayoutProps) {
    useCashirooFlash();

    return (
        <AiCopilotProvider>
            <AppShell variant="sidebar">
                <AppSidebar />
                <AppContent
                    variant="sidebar"
                    className="min-w-0 overflow-x-hidden"
                >
                    <AppSidebarHeader breadcrumbs={breadcrumbs} />
                    {children}
                </AppContent>
                <AiCopilotPanel />
            </AppShell>
        </AiCopilotProvider>
    );
}
