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
