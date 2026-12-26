export function formatRupiah(amount: number | string | null | undefined): string {
    const num = Number(amount ?? 0);

    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number.isFinite(num) ? num : 0);
}

export function formatQty(value: number | string | null | undefined): string {
    const num = Number(value ?? 0);

    if (!Number.isFinite(num)) {
        return '0';
    }

    return Number.isInteger(num)
        ? String(num)
        : num.toLocaleString('id-ID', { maximumFractionDigits: 3 });
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
    cash: 'Tunai',
    qris: 'QRIS',
    transfer: 'Transfer',
    kasbon: 'Kasbon / Piutang',
    other: 'Lainnya',
};

export const FNB_ORDER_TYPE_LABELS: Record<string, string> = {
    dine_in: 'Dine-in',
    takeaway: 'Takeaway',
    delivery: 'Delivery',
};

export const FNB_KITCHEN_STATUS_LABELS: Record<string, string> = {
    queued: 'Antri',
    cooking: 'Dimasak',
    ready: 'Siap Saji',
    served: 'Diantar',
};

export const WORKSHOP_STATUS_LABELS: Record<string, string> = {
    queued: 'Antri',
    in_progress: 'Dikerjakan',
    done: 'Selesai',
    picked_up: 'Sudah Diambil / Lunas',
    cancelled: 'Dibatalkan',
};

export const WHATSAPP_ORDER_STATUS_LABELS: Record<string, string> = {
    new: 'Baru',
    processing: 'Diproses',
    converted: 'Selesai / Jadi Nota',
    cancelled: 'Dibatalkan',
};

export const WHATSAPP_MESSAGE_TYPE_LABELS: Record<string, string> = {
    receipt: 'Struk Digital',
    order_confirm: 'Konfirmasi Order',
    order_inbound: 'Order Masuk',
    test: 'Tes Kirim',
    general: 'Umum',
};

export const FINANCE_ACCOUNT_TYPE_LABELS: Record<string, string> = {
    cash: 'Kas Tunai',
    bank: 'Rekening Bank',
    qris: 'Dompet QRIS',
    ewallet: 'E-Wallet',
};

export const FINANCE_TX_TYPE_LABELS: Record<string, string> = {
    in: 'Kas Masuk',
    out: 'Kas Keluar',
    transfer: 'Transfer',
};

export const ACCOUNTING_TYPE_LABELS: Record<string, string> = {
    asset: 'Aset / Harta',
    liability: 'Kewajiban / Hutang',
    equity: 'Modal / Ekuitas',
    revenue: 'Pendapatan',
    expense: 'Beban / HPP',
};

export const JOURNAL_SOURCE_LABELS: Record<string, string> = {
    manual: 'Manual',
    pos_sale: 'Penjualan POS',
    stock_purchase: 'Kulakan',
    finance_cashflow: 'Arus Kas',
    reversal: 'Pembalik',
};

export const STAFF_ATTENDANCE_LABELS: Record<string, string> = {
    present: 'Hadir',
    late: 'Terlambat',
    leave: 'Izin / Cuti',
    absent: 'Alpha',
};
