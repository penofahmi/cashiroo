import { router } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { getCsrfToken } from '@/lib/csrf';
import type {
    CartLine,
    PaymentDraft,
    PosItem,
    ReceiptData,
} from '@/types';

export function usePosCart({ canDiscount }: { canDiscount: boolean }) {
    const [cart, setCart] = useState<CartLine[]>([]);
    const [customerId, setCustomerId] = useState<string>('walk-in');
    const [orderDiscount, setOrderDiscount] = useState<string>('0');
    const [notes, setNotes] = useState('');
    const [payments, setPayments] = useState<PaymentDraft[]>([
        { method: 'cash', amount: '', reference: '' },
    ]);
    const [submitting, setSubmitting] = useState(false);

    const addToCart = (item: PosItem) => {
        setCart((prev) => {
            const existing = prev.find((line) => line.item.id === item.id);

            if (existing) {
                return prev.map((line) =>
                    line.item.id === item.id
                        ? { ...line, quantity: line.quantity + 1 }
                        : line,
                );
            }

            return [...prev, { item, quantity: 1, discount_amount: 0 }];
        });
    };

    const updateQty = (itemId: number, delta: number) => {
        setCart((prev) =>
            prev
                .map((line) =>
                    line.item.id === itemId
                        ? {
                              ...line,
                              quantity: Math.max(0, line.quantity + delta),
                          }
                        : line,
                )
                .filter((line) => line.quantity > 0),
        );
    };

    const removeLine = (itemId: number) => {
        setCart((prev) => prev.filter((line) => line.item.id !== itemId));
    };

    const clearCart = () => setCart([]);

    const subtotal = useMemo(
        () =>
            cart.reduce(
                (sum, line) =>
                    sum +
                    Math.max(
                        0,
                        line.item.sell_price * line.quantity -
                            line.discount_amount,
                    ),
                0,
            ),
        [cart],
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
        removeLine,
        clearCart,
        initializePayments,
        addSplitPayment,
        updatePayment,
        removePayment,
        submitCheckout,
    };
}
