import { usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';

export function useCashiroo() {
    const { cashiroo, auth } = usePage().props;

    const hasPermission = (permission: string): boolean => {
        if (!cashiroo) {
            return false;
        }

        if (auth?.user?.is_super_admin) {
            return true;
        }

        return (
            cashiroo.permissions.includes('*') ||
            cashiroo.permissions.includes(permission)
        );
    };

    const hasModule = (moduleKey: string): boolean => {
        return (
            cashiroo?.currentOutlet?.enabled_modules.includes(moduleKey) ??
            false
        );
    };

    return {
        currentOutlet: cashiroo?.currentOutlet ?? null,
        outlets: cashiroo?.outlets ?? [],
        permissions: cashiroo?.permissions ?? [],
        moduleNavigation: cashiroo?.moduleNavigation ?? [],
        businessTypes: cashiroo?.businessTypes ?? {},
        notifications: cashiroo?.notifications ?? {
            unreadCount: 0,
            items: [],
        },
        hasPermission,
        hasModule,
    };
}

export function useCashirooFlash() {
    const { flash } = usePage().props;

    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success);
        }

        if (flash?.error) {
            toast.error(flash.error);
        }
    }, [flash?.success, flash?.error]);
}
