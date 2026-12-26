import type { ItemUnitOption, WholesaleTierOption } from './retail';

export type CategoryOption = {
    id: number;
    name: string;
    type: string;
};

export type CategoryDetail = CategoryOption & {
    slug: string;
    items_count: number;
};

export type PosItem = {
    id: number;
    category_id: number | null;
    category_name: string | null;
    sku: string | null;
    barcode: string | null;
    name: string;
    item_type: 'product' | 'service' | string;
    unit: string;
    sell_price: number;
    stock_qty: number;
    track_stock: boolean;
    is_low_stock: boolean;
    units?: ItemUnitOption[];
    wholesale_tiers?: WholesaleTierOption[];
};

export type CatalogItem = PosItem & {
    cost_price: number;
    min_stock: number;
    is_active: boolean;
};

export type CartLine = {
    item: PosItem;
    item_unit_id?: number | null;
    quantity: number;
    discount_amount: number;
};

export type PaymentMethod = 'cash' | 'qris' | 'transfer' | 'kasbon' | 'other';

export type PaymentDraft = {
    method: PaymentMethod;
    amount: string;
    reference: string;
};

export type ReceiptData = {
    id: number;
    invoice_number: string;
    transacted_at: string | null;
    cashier_name: string;
    customer_name: string;
    subtotal: number;
    discount_amount: number;
    total_amount: number;
    paid_amount: number;
    change_amount: number;
    status: string;
    notes: string | null;
    void_reason?: string | null;
    items: {
        item_name: string;
        unit: string;
        quantity: number;
        unit_price: number;
        discount_amount: number;
        subtotal: number;
    }[];
    payments: {
        method: string;
        amount: number;
        reference: string | null;
    }[];
};

export type OutletReceiptMeta = {
    name: string;
    phone: string | null;
    address: string | null;
    receipt_header: string | null;
    receipt_footer: string | null;
} | null;

export type ContactRecord = {
    id: number;
    name: string;
    phone: string | null;
    email?: string | null;
    address?: string | null;
};

export type ActiveShiftSummary = {
    id: number;
    shift_code: string;
    opened_by?: string;
    opened_at: string | null;
    opening_cash: number;
    net_cash_sales?: number;
    cash_in?: number;
    cash_out?: number;
    expected_cash?: number;
    transactions_count?: number;
};

export type CashMovementRecord = {
    id: number;
    type: 'in' | 'out' | string;
    category: string;
    amount: number;
    description: string;
    user_name: string;
    happened_at: string | null;
};

export type ShiftHistoryRecord = {
    id: number;
    shift_code: string;
    user_name: string;
    opened_at: string | null;
    closed_at: string | null;
    opening_cash: number;
    expected_cash: number;
    actual_cash: number | null;
    difference: number;
    notes: string | null;
};

export type PurchaseRecord = {
    id: number;
    reference_no: string;
    supplier_name: string;
    user_name: string;
    purchased_at: string | null;
    total_amount: number;
    notes: string | null;
    items_count: number;
    items: {
        item_name: string;
        quantity: number;
        unit_cost: number;
        subtotal: number;
    }[];
};

export type PurchaseProductOption = {
    id: number;
    name: string;
    sku: string | null;
    unit: string;
    cost_price: number;
    stock_qty: number;
};

export type ReportSummary = {
    transactionsCount: number;
    voidedCount: number;
    grossSales: number;
    totalDiscount: number;
    totalCogs: number;
    grossProfit: number;
    operationalExpenses: number;
    estimatedNetProfit: number;
};

export type PaymentBreakdownRow = {
    method: string;
    count: number;
    total: number;
};

export type TopItemRow = {
    item_name: string;
    unit: string;
    qty: number;
    revenue: number;
};

export type LocalBackupRow = {
    filename: string;
    size_kb: number;
    created_at: string;
};
