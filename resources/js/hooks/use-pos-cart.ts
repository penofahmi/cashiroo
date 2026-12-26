import { router } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { getCsrfToken } from '@/lib/csrf';
import type { CartLine, PaymentDraft, PosItem, ReceiptData } from '@/types';

export function resolveCartLinePricing(line: CartLine, hasRetail: boolean) {
    let unitName = line.item.unit;
    let unitPrice = line.item.sell_price;
    let wholesaleLabel: string | null = null;

    if (hasRetail && line.item_unit_id) {
        const selected = line.item.units?.find(
            (u) => u.id === line.item_unit_id,
        );

        if (selected) {
            unitName = selected.unit_name;
            unitPrice = selected.sell_price;
        }
    } else if (hasRetail && line.item.wholesale_tiers?.length) {
        const matched = [...line.item.wholesale_tiers]
            .filter((tier) => line.quantity >= tier.min_qty)
            .sort((a, b) => b.min_qty - a.min_qty)[0];

        if (matched) {
            unitPrice = matched.unit_price;
            wholesaleLabel = matched.label ?? `Grosir >= ${matched.min_qty}`;
        }
    }

    const lineSubtotal = Math.max(
        0,
        unitPrice * line.quantity - line.discount_amount,
    );

    return { unitName, unitPrice, wholesaleLabel, lineSubtotal };
}

export function usePosCart({
    canDiscount,
    hasRetail,
}: {
    canDiscount: boolean;
    hasRetail: boolean;
}) {
    const [cart, setCart] = useState<CartLine[]>([]);
    const [customerId, setCustomerId] = useState<string>('walk-in');
    const [orderDiscount, setOrderDiscount] = useState<string>('0');
    const [notes, setNotes] = useState('');
    const [payments, setPayments] = useState<PaymentDraft[]>([
        { method: 'cash', amount: '', reference: '' },
    ]);
    const [submitting, setSubmitting] = useState(false);

    const addToCart = (item: PosItem, itemUnitId: number | null = null) => {
        setCart((prev) => {
            const existing = prev.find(
                (line) =>
                    line.item.id === item.id &&
                    (line.item_unit_id ?? null) === itemUnitId,
            );

            if (existing) {
                return prev.map((line) =>
                    line.item.id === item.id &&
                    (line.item_unit_id ?? null) === itemUnitId
                        ? { ...line, quantity: line.quantity + 1 }
                        : line,
                );
            }

            return [
                ...prev,
                {
                    item,
                    item_unit_id: itemUnitId,
                    quantity: 1,
                    discount_amount: 0,
                },
            ];
        });
    };

    const updateQty = (
        itemId: number,
        itemUnitId: number | null | undefined,
        delta: number,
    ) => {
        const targetUnit = itemUnitId ?? null;

        setCart((prev) =>
            prev
                .map((line) =>
                    line.item.id === itemId &&
                    (line.item_unit_id ?? null) === targetUnit
                        ? {
                              ...line,
                              quantity: Math.max(0, line.quantity + delta),
                          }
                        : line,
                )
                .filter((line) => line.quantity > 0),
        );
    };

    const changeLineUnit = (
        itemId: number,
        currentUnitId: number | null | undefined,
        nextUnitId: number | null,
    ) => {
        const currentUnit = currentUnitId ?? null;

        setCart((prev) =>
            prev.map((line) =>
                line.item.id === itemId &&
                (line.item_unit_id ?? null) === currentUnit
                    ? { ...line, item_unit_id: nextUnitId }
                    : line,
            ),
        );
    };

    const removeLine = (
        itemId: number,
        itemUnitId: number | null | undefined,
    ) => {
        const targetUnit = itemUnitId ?? null;

        setCart((prev) =>
            prev.filter(
                (line) =>
                    !(
                        line.item.id === itemId &&
                        (line.item_unit_id ?? null) === targetUnit
                    ),
            ),
        );
    };

    const clearCart = () => setCart([]);

    const subtotal = useMemo(
        () =>
            cart.reduce(
                (sum, line) =>
                    sum + resolveCartLinePricing(line, hasRetail).lineSubtotal,
                0,
            ),
        [cart, hasRetail],
    );

    const parsedDiscount = canDiscount
        ? Math.max(0, Number(orderDiscount) || 0)
        : 0;
    const totalAmount = Math.max(0, subtotal - parsedDiscount);

    const totalPaid = useMemo(
        () => payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
        [payments],
    );

    const changeAmount = Math.max(0, totalPaid - totalAmount);
    const remainingAmount = Math.max(0, totalAmount - totalPaid);

    const initializePayments = () => {
        setPayments([
            { method: 'cash', amount: String(totalAmount), reference: '' },
        ]);
    };

    const addSplitPayment = () => {
        setPayments((prev) => [
            ...prev,
            {
                method: 'qris',
                amount: remainingAmount > 0 ? String(remainingAmount) : '',
                reference: '',
            },
        ]);
    };

    const updatePayment = (index: number, patch: Partial<PaymentDraft>) => {
        setPayments((prev) =>
            prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)),
        );
    };

    const removePayment = (index: number) => {
        setPayments((prev) => prev.filter((_, idx) => idx !== index));
    };

    const submitCheckout = async (
        onCompleted: (receipt: ReceiptData | null) => void,
    ) => {
        if (remainingAmount > 0) {
            toast.error('Jumlah pembayaran masih kurang dari total belanja.');

            return;
        }

        const hasKasbonPayment = payments.some(
            (p) => p.method === 'kasbon' && (Number(p.amount) || 0) > 0,
        );

        if (hasKasbonPayment && customerId === 'walk-in') {
            toast.error(
                'Pilih pelanggan terlebih dahulu di keranjang untuk pembayaran Kasbon.',
            );

            return;
        }

        setSubmitting(true);

        try {
            const response = await fetch('/pos/checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({
                    customer_id:
                        customerId === 'walk-in' ? null : Number(customerId),
                    discount_amount: parsedDiscount,
                    notes: notes.trim() || null,
                    items: cart.map((line) => ({
                        item_id: line.item.id,
                        item_unit_id: line.item_unit_id ?? null,
                        quantity: line.quantity,
                        discount_amount: line.discount_amount,
                    })),
                    payments: payments
                        .filter((p) => (Number(p.amount) || 0) > 0)
                        .map((p) => ({
                            method: p.method,
                            amount: Number(p.amount),
                            reference: p.reference.trim() || null,
                        })),
                }),
            });

            const data = (await response.json()) as {
                message?: string;
                receipt?: ReceiptData;
            };

            if (!response.ok) {
                toast.error(data.message ?? 'Checkout gagal diproses.');

                return;
            }

            toast.success('Transaksi berhasil disimpan!');
            setCart([]);
            setOrderDiscount('0');
            setNotes('');
            setCustomerId('walk-in');
            onCompleted(data.receipt ?? null);
            router.reload({ only: ['items'] });
        } catch {
            toast.error('Terjadi kendala saat menyimpan transaksi.');
        } finally {
            setSubmitting(false);
        }
    };

    return {
        cart,
        customerId,
        setCustomerId,
        orderDiscount,
        setOrderDiscount,
        notes,
        setNotes,
        payments,
        setPayments,
        submitting,
        subtotal,
        parsedDiscount,
        totalAmount,
        totalPaid,
        changeAmount,
        remainingAmount,
        addToCart,
        updateQty,
        changeLineUnit,
        removeLine,
        clearCart,
        initializePayments,
        addSplitPayment,
        updatePayment,
        removePayment,
        submitCheckout,
    };
}
