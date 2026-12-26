import { Printer } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { formatQty, formatRupiah, PAYMENT_METHOD_LABELS } from '@/lib/format';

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

export function ThermalReceiptDialog({
    receipt,
    outlet,
    onClose,
}: {
    receipt: ReceiptData | null;
    outlet: OutletReceiptMeta;
    onClose: () => void;
}) {
    const [paperSize, setPaperSize] = useState<'58mm' | '80mm'>('58mm');

    const handlePrint = () => {
        if (!receipt) {
            return;
        }

        const widthCss = paperSize === '58mm' ? '58mm' : '80mm';
        const win = window.open('', '_blank', 'width=420,height=680');

        if (!win) {
            window.print();

            return;
        }

        const itemRows = receipt.items
            .map(
                (item) => `
                <div style="margin-bottom:4px;">
                    <div style="font-weight:600;">${item.item_name}</div>
                    <div style="display:flex;justify-content:space-between;font-size:11px;">
                        <span>${formatQty(item.quantity)} ${item.unit} x ${formatRupiah(item.unit_price)}</span>
                        <span>${formatRupiah(item.subtotal)}</span>
                    </div>
                </div>
            `,
            )
            .join('');

        const paymentRows = receipt.payments
            .map(
                (p) => `
                <div style="display:flex;justify-content:space-between;font-size:11px;">
                    <span>${PAYMENT_METHOD_LABELS[p.method] ?? p.method}</span>
                    <span>${formatRupiah(p.amount)}</span>
                </div>
            `,
            )
            .join('');

        win.document.write(`<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>Struk ${receipt.invoice_number}</title>
<style>
    @page { margin: 4mm; size: ${widthCss} auto; }
    body { font-family: monospace; font-size: 12px; width: ${widthCss}; margin: 0 auto; color: #000; }
    .center { text-align: center; }
    .line { border-top: 1px dashed #000; margin: 6px 0; }
    .row { display: flex; justify-content: space-between; }
</style>
</head>
<body>
    <div class="center">
        <div style="font-size:14px;font-weight:700;">${outlet?.name ?? 'Cashiroo'}</div>
        ${outlet?.address ? `<div style="font-size:11px;">${outlet.address}</div>` : ''}
        ${outlet?.phone ? `<div style="font-size:11px;">${outlet.phone}</div>` : ''}
        ${outlet?.receipt_header ? `<div style="font-size:11px;margin-top:4px;">${outlet.receipt_header}</div>` : ''}
    </div>
    <div class="line"></div>
    <div style="font-size:11px;">
        <div class="row"><span>Nota</span><span>${receipt.invoice_number}</span></div>
        <div class="row"><span>Waktu</span><span>${receipt.transacted_at ?? '-'}</span></div>
        <div class="row"><span>Kasir</span><span>${receipt.cashier_name}</span></div>
        <div class="row"><span>Pelanggan</span><span>${receipt.customer_name}</span></div>
    </div>
    <div class="line"></div>
    ${itemRows}
    <div class="line"></div>
    <div class="row"><span>Subtotal</span><span>${formatRupiah(receipt.subtotal)}</span></div>
    ${receipt.discount_amount > 0 ? `<div class="row"><span>Diskon</span><span>-${formatRupiah(receipt.discount_amount)}</span></div>` : ''}
    <div class="row" style="font-weight:700;font-size:13px;margin-top:2px;"><span>TOTAL</span><span>${formatRupiah(receipt.total_amount)}</span></div>
    <div class="line"></div>
    ${paymentRows}
    <div class="row" style="font-weight:600;margin-top:2px;"><span>Kembali</span><span>${formatRupiah(receipt.change_amount)}</span></div>
    <div class="line"></div>
    <div class="center" style="font-size:11px;margin-top:6px;">
        ${outlet?.receipt_footer ?? 'Terima kasih atas kunjungan Anda!'}
    </div>
</body>
</html>`);
        win.document.close();
        win.focus();
        setTimeout(() => {
            win.print();
            win.close();
        }, 150);
    };

    return (
        <Dialog open={receipt !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Struk Transaksi</DialogTitle>
                    <DialogDescription>
                        Pratinjau cetak thermal ({paperSize}) untuk nota{' '}
                        {receipt?.invoice_number}
                    </DialogDescription>
                </DialogHeader>

                {receipt && (
                    <div className="space-y-4">
                        <div className="flex justify-center gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant={
                                    paperSize === '58mm' ? 'default' : 'outline'
                                }
                                onClick={() => setPaperSize('58mm')}
                            >
                                Thermal 58mm
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant={
                                    paperSize === '80mm' ? 'default' : 'outline'
                                }
                                onClick={() => setPaperSize('80mm')}
                            >
                                Thermal 80mm
                            </Button>
                        </div>

                        <div
                            className={`mx-auto rounded-lg border bg-white p-4 font-mono text-xs text-neutral-900 shadow-xs ${
                                paperSize === '58mm' ? 'max-w-[270px]' : 'max-w-[340px]'
                            }`}
                        >
                            <div className="space-y-0.5 text-center">
                                <p className="text-sm font-bold">
                                    {outlet?.name ?? 'Cashiroo'}
                                </p>
                                {outlet?.address && (
                                    <p className="text-[11px] text-neutral-600">
                                        {outlet.address}
                                    </p>
                                )}
                                {outlet?.phone && (
                                    <p className="text-[11px] text-neutral-600">
                                        {outlet.phone}
                                    </p>
                                )}
                            </div>

                            <Separator className="my-2 border-dashed bg-neutral-300" />

                            <div className="space-y-0.5 text-[11px]">
                                <div className="flex justify-between">
                                    <span>Nota</span>
                                    <span>{receipt.invoice_number}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Waktu</span>
                                    <span>{receipt.transacted_at}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Kasir</span>
                                    <span>{receipt.cashier_name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Pelanggan</span>
                                    <span>{receipt.customer_name}</span>
                                </div>
                            </div>

                            <Separator className="my-2 border-dashed bg-neutral-300" />

                            <div className="space-y-2">
                                {receipt.items.map((item, idx) => (
                                    <div key={idx}>
                                        <p className="font-semibold">
                                            {item.item_name}
                                        </p>
                                        <div className="flex justify-between text-[11px]">
                                            <span>
                                                {formatQty(item.quantity)}{' '}
                                                {item.unit} x{' '}
                                                {formatRupiah(item.unit_price)}
                                            </span>
                                            <span>
                                                {formatRupiah(item.subtotal)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <Separator className="my-2 border-dashed bg-neutral-300" />

                            <div className="space-y-1 text-[11px]">
                                <div className="flex justify-between">
                                    <span>Subtotal</span>
                                    <span>{formatRupiah(receipt.subtotal)}</span>
                                </div>
                                {receipt.discount_amount > 0 && (
                                    <div className="flex justify-between text-red-600">
                                        <span>Diskon</span>
                                        <span>
                                            -
                                            {formatRupiah(
                                                receipt.discount_amount,
                                            )}
                                        </span>
                                    </div>
                                )}
                                <div className="flex justify-between text-xs font-bold">
                                    <span>TOTAL</span>
                                    <span>
                                        {formatRupiah(receipt.total_amount)}
                                    </span>
                                </div>
                            </div>

                            <Separator className="my-2 border-dashed bg-neutral-300" />

                            <div className="space-y-0.5 text-[11px]">
                                {receipt.payments.map((payment, idx) => (
                                    <div
                                        key={idx}
                                        className="flex justify-between"
                                    >
                                        <span>
                                            {PAYMENT_METHOD_LABELS[
                                                payment.method
                                            ] ?? payment.method}
                                        </span>
                                        <span>
                                            {formatRupiah(payment.amount)}
                                        </span>
                                    </div>
                                ))}
                                <div className="flex justify-between font-semibold">
                                    <span>Kembali</span>
                                    <span>
                                        {formatRupiah(receipt.change_amount)}
                                    </span>
                                </div>
                            </div>

                            <p className="mt-3 text-center text-[11px] text-neutral-600">
                                {outlet?.receipt_footer ??
                                    'Terima kasih telah berbelanja!'}
                            </p>
                        </div>
                    </div>
                )}

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onClose}>
                        Tutup
                    </Button>
                    <Button type="button" onClick={handlePrint}>
                        <Printer className="mr-2 size-4" />
                        Cetak Struk
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
