export type AccountingAccountType =
    | 'asset'
    | 'liability'
    | 'equity'
    | 'revenue'
    | 'expense';

export interface AccountingAccountOption {
    id: number;
    code: string;
    name: string;
    type: AccountingAccountType | string;
    normal_balance: 'debit' | 'credit' | string;
}

export interface AccountingCoaRecord extends AccountingAccountOption {
    is_system: boolean;
    total_debit: number;
    total_credit: number;
    balance: number;
}

export interface JournalLineRecord {
    id: number;
    account_code: string;
    account_name: string;
    description: string | null;
    debit: number;
    credit: number;
}

export interface JournalEntryRecord {
    id: number;
    entry_number: string;
    entry_date: string | null;
    description: string;
    source_type: string;
    total_debit: number;
    total_credit: number;
    status: 'posted' | 'reversed' | string;
    user_name: string;
    lines: JournalLineRecord[];
}

export interface LedgerRowRecord {
    id: number;
    entry_date: string | null;
    entry_number: string;
    description: string;
    debit: number;
    credit: number;
    running_balance: number;
}

export interface TrialBalanceData {
    rows: Array<{
        id: number;
        code: string;
        name: string;
        type: string;
        total_debit: number;
        total_credit: number;
        ending_debit: number;
        ending_credit: number;
    }>;
    total_debit: number;
    total_credit: number;
    is_balanced: boolean;
}

export interface BalanceSheetItem {
    code: string;
    name: string;
    balance: number;
}

export interface BalanceSheetData {
    as_of: string;
    assets: BalanceSheetItem[];
    liabilities: BalanceSheetItem[];
    equities: BalanceSheetItem[];
    current_period_net_income: number;
    total_assets: number;
    total_liabilities: number;
    total_equity: number;
    total_liabilities_and_equity: number;
    is_balanced: boolean;
}
