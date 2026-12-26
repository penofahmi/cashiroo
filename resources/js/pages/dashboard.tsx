import { Head } from '@inertiajs/react';
import { DashboardHeroCard } from '@/components/dashboard/dashboard-hero-card';
import {
    DashboardKpiGrid,
    type DashboardStats,
} from '@/components/dashboard/dashboard-kpi-grid';
import { QuickModulesCard } from '@/components/dashboard/quick-modules-card';
import { RecentNotificationsCard } from '@/components/dashboard/recent-notifications-card';
import { RoadmapCard } from '@/components/dashboard/roadmap-card';
import {
    SystemHealthCard,
    type SystemHealthInfo,
} from '@/components/dashboard/system-health-card';
import { dashboard } from '@/routes';
import type { ModuleDefinition, OutletNotificationItem } from '@/types';

type DashboardProps = {
    modules: ModuleDefinition[];
    stats: DashboardStats;
    systemHealth: SystemHealthInfo;
    recentNotifications: OutletNotificationItem[];
};

export default function Dashboard({
    modules,
    stats,
    systemHealth,
    recentNotifications,
}: DashboardProps) {
    return (
        <>
            <Head title="Dashboard Admin" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <DashboardHeroCard />
                <DashboardKpiGrid stats={stats} />

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <QuickModulesCard modules={modules} />
                        <RecentNotificationsCard
                            notifications={recentNotifications}
                        />
                    </div>

                    <div className="space-y-6">
                        <SystemHealthCard health={systemHealth} />
                        <RoadmapCard />
                    </div>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard Admin', href: dashboard() }],
};
