export type ItemUnitOption = {
    id: number;
    unit_name: string;
    conversion_qty: number;
    sell_price: number;
    barcode: string | null;
};

export type WholesaleTierOption = {
    id: number;
    min_qty: number;
    unit_price: number;
    label: string | null;
};

export type RetailProductPricing = {
    id: number;
    name: string;
    sku: string | null;
    unit: string;
    cost_price: number;
    sell_price: number;
    stock_qty: number;
    units: ItemUnitOption[];
    wholesale_tiers: WholesaleTierOption[];
};

export type KasbonPaymentRow = {
    id: number;
    amount: number;
    method: string;
    reference: string | null;
    paid_at: string | null;
    user_name: string;
};

export type KasbonRecord = {
    id: number;
    reference_no: string;
    customer_id: number;
    customer_name: string;
    customer_phone: string | null;
    invoice_number: string | null;
    total_amount: number;
    paid_amount: number;
    remaining_amount: number;
    due_date: string | null;
    status: 'unpaid' | 'partial' | 'paid' | string;
    notes: string | null;
    created_at: string | null;
    payments: KasbonPaymentRow[];
};

export type KasbonSummary = {
    totalReceivable: number;
    activeDebtorsCount: number;
    openEntriesCount: number;
    totalCollected: number;
};

export type OpnameProductOption = {
    id: number;
    name: string;
    sku: string | null;
    unit: string;
    cost_price: number;
    stock_qty: number;
    min_stock: number;
};

export type StockOpnameRecord = {
    id: number;
    opname_code: string;
    opname_date: string | null;
    user_name: string;
    total_items_checked: number;
    total_variance_value: number;
    notes: string | null;
    items: {
        item_name: string;
        system_qty: number;
        physical_qty: number;
        variance_qty: number;
        variance_value: number;
    }[];
};
