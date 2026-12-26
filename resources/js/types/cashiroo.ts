export type OutletSummary = {
    id: number;
    code: string;
    name: string;
    business_type: string;
    enabled_modules: string[];
};

export type OutletDetail = OutletSummary & {
    phone: string | null;
    address: string | null;
    receipt_header: string | null;
    receipt_footer: string | null;
    is_active: boolean;
    users_count: number;
};

export type BusinessTypeOption = {
    label: string;
    description: string;
};

export type ModulePermission = {
    key: string;
    label: string;
    description: string;
};

export type ModuleNavItem = {
    title: string;
    href: string;
    icon: string;
    permission: string;
    badge?: string;
};

export type ModulePosSlot = {
    slot: string;
    label: string;
    description: string;
};

export type ModuleDefinition = {
    key: string;
    name: string;
    description: string;
    category: 'vertical' | 'integration' | string;
    icon: string;
    business_types: string[];
    dependencies: string[];
    permissions: ModulePermission[];
    navigation: ModuleNavItem[];
    pos_slots: ModulePosSlot[];
    is_enabled: boolean;
    config: Record<string, unknown>;
};

export type ModuleNavigationGroup = {
    module_key: string;
    module_name: string;
    items: ModuleNavItem[];
};

export type PermissionGroup = {
    group: string;
    module_key: string | null;
    label: string;
    permissions: ModulePermission[];
};

export type RoleItem = {
    id: number;
    outlet_id: number | null;
    slug: string;
    name: string;
    description: string | null;
    is_system: boolean;
    permissions: string[];
};

export type OutletMember = {
    id: number;
    name: string;
    email: string;
    is_super_admin: boolean;
    role_id: number | null;
};

export type OutletNotificationItem = {
    id: number;
    category: string;
    level: 'info' | 'success' | 'warning' | string;
    title: string;
    body: string;
    action_url: string | null;
    read_at: string | null;
    created_at_human: string | null;
};

export type CashirooSharedProps = {
    currentOutlet: OutletSummary | null;
    outlets: OutletSummary[];
    permissions: string[];
    moduleNavigation: ModuleNavigationGroup[];
    businessTypes: Record<string, BusinessTypeOption>;
    notifications: {
        unreadCount: number;
        items: OutletNotificationItem[];
    };
};

export type FlashProps = {
    success?: string | null;
    error?: string | null;
};
