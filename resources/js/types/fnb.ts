export type FnbOrderType = 'dine_in' | 'takeaway' | 'delivery';
export type FnbKitchenStatus = 'queued' | 'cooking' | 'ready' | 'served';

export type FnbModifierOption = {
    id: number;
    group_name: string;
    name: string;
    extra_price: number;
};

export type FnbTableOption = {
    id: number;
    code: string;
    name: string;
    area: string;
    capacity?: number;
    status: 'available' | 'occupied' | 'reserved' | string;
    active_order?: {
        id: number;
        order_number: string;
        guest_name: string | null;
        subtotal: number;
        kitchen_status: FnbKitchenStatus | string;
        items_count: number;
    } | null;
};

export type FnbOrderItemRow = {
    id: number;
    item_id?: number | null;
    item_name: string;
    unit: string;
    quantity: number;
    unit_price?: number;
    modifiers_total?: number;
    modifiers: FnbModifierOption[];
    kitchen_note: string | null;
    subtotal?: number;
    kitchen_status: FnbKitchenStatus | string;
};

export type FnbOpenBill = {
    id: number;
    order_number: string;
    order_type: FnbOrderType | string;
    table_id?: number | null;
    table_name: string | null;
    table_code: string | null;
    customer_id?: number | null;
    customer_name?: string | null;
    guest_name: string;
    kitchen_status: FnbKitchenStatus | string;
    bill_status: string;
    subtotal: number;
    notes: string | null;
    opened_at: string | null;
    opened_human: string | null;
    items: FnbOrderItemRow[];
};

export type FnbMenuItemOption = {
    id: number;
    name: string;
    unit: string;
    sell_price: number;
    item_type: string;
};
