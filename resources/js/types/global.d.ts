import type { Auth } from '@/types/auth';
import type { CashirooSharedProps, FlashProps } from '@/types/cashiroo';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            auth: Auth;
            cashiroo: CashirooSharedProps;
            flash: FlashProps;
            sidebarOpen: boolean;
            [key: string]: unknown;
        };
    }
}
