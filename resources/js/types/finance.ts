export interface FinanceAccountRecord {
    id: number;
    code: string;
    name: string;
    account_type: 'cash' | 'bank' | 'ewallet' | 'qris' | string;
    account_number: string | null;
    opening_balance: number;
    current_balance: number;
    is_default: boolean;
}

export interface FinanceTransactionRecord {
    id: number;
    reference_number: string;
    type: 'in' | 'out' | 'transfer' | string;
    category: string;
    amount: number;
    account_name: string;
    target_account_name: string | null;
    description: string | null;
    transacted_at: string | null;
    user_name: string;
}

export interface FinanceDebtRecord {
    id: number;
    code: string;
    debt_type: 'payable' | 'receivable' | string;
    party_name: string;
    total_amount: number;
    paid_amount: number;
    remaining_amount: number;
    due_date: string | null;
    status: 'open' | 'partial' | 'paid' | string;
    notes: string | null;
}

export interface FinanceSummary {
    totalBalance: number;
    totalInMonth: number;
    totalOutMonth: number;
    openPayable: number;
    openReceivable: number;
}

export interface FinancePartyOption {
    id: number;
    name: string;
}

export interface FinanceProfitLossReport {
    pos_transactions_count: number;
    pos_revenue: number;
    pos_cogs: number;
    gross_profit: number;
    gross_margin_percent: number;
    other_income: number;
    shift_expenses: number;
    finance_expenses: number;
    total_expenses: number;
    net_profit: number;
    net_margin_percent: number;
    income_breakdown: Array<{
        category: string;
        amount: number;
        count: number;
    }>;
    expense_breakdown: Array<{
        category: string;
        amount: number;
    }>;
}
