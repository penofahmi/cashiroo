export interface PromoCampaignRecord {
    id: number;
    code: string;
    name: string;
    campaign_type: 'voucher' | 'bundle' | string;
    discount_type: 'percent' | 'fixed' | string;
    discount_value: number;
    min_purchase: number;
    max_discount: number | null;
    usage_limit: number | null;
    usage_count: number;
    starts_at: string | null;
    ends_at: string | null;
    bundle_items: string[];
    is_active: boolean;
}

export interface LoyaltyCustomerRecord {
    id: number;
    name: string;
    phone: string | null;
    points_balance: number;
}

export interface LoyaltyLedgerRecord {
    id: number;
    customer_name: string;
    type: 'earn' | 'redeem' | 'adjust' | string;
    points: number;
    balance_after: number;
    notes: string | null;
    recorded_at: string | null;
    user_name: string;
}
