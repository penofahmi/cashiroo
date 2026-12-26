import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { formatRupiah } from '@/lib/format';
import type {
    FnbMenuItemOption,
    FnbModifierOption,
    FnbOpenBill,
    FnbOrderType,
    FnbTableOption,
} from '@/types';

export function FnbOrderDialog({
    open,
    onOpenChange,
    targetBill,
    initialTableId,
    tables,
    menuItems,
    modifiers,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    targetBill: FnbOpenBill | null;
    initialTableId: number | null;
    tables: FnbTableOption[];
    menuItems: FnbMenuItemOption[];
    modifiers: FnbModifierOption[];
}) {
    const [orderType, setOrderType] = useState<FnbOrderType>('dine_in');
    const [tableId, setTableId] = useState<string>('none');
    const [guestName, setGuestName] = useState('');
    const [itemId, setItemId] = useState<string>(
        menuItems[0] ? String(menuItems[0].id) : '',
    );
    const [quantity, setQuantity] = useState('1');
    const [selectedModifierIds, setSelectedModifierIds] = useState<number[]>(
        [],
    );
    const [kitchenNote, setKitchenNote] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!open) {
            return;
        }

        setOrderType('dine_in');
        setTableId(initialTableId ? String(initialTableId) : 'none');
        setGuestName('');
        setItemId(menuItems[0] ? String(menuItems[0].id) : '');
        setQuantity('1');
        setSelectedModifierIds([]);
        setKitchenNote('');
    }, [open, initialTableId, targetBill]);

    const toggleModifier = (id: number, checked: boolean) => {
        setSelectedModifierIds((prev) =>
            checked ? Array.from(new Set([...prev, id])) : prev.filter((x) => x !== id),
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!itemId) {
            return;
        }

        setSubmitting(true);

        const itemPayload = [
            {
                item_id: Number(itemId),
                quantity: Number(quantity) || 1,
                modifier_ids: selectedModifierIds,
                kitchen_note: kitchenNote.trim() || null,
            },
        ];

        if (targetBill) {
            router.post(
                `/modules/fnb/orders/${targetBill.id}/items`,
                { items: itemPayload },
                {
                    preserveScroll: true,
                    onSuccess: () => onOpenChange(false),
                    onFinish: () => setSubmitting(false),
                },
            );
        } else {
            router.post(
                '/modules/fnb/orders',
                {
                    order_type: orderType,
                    fnb_table_id:
                        orderType === 'dine_in' && tableId !== 'none'
                            ? Number(tableId)
                            : null,
                    guest_name: guestName.trim() || null,
                    items: itemPayload,
                },
                {
                    preserveScroll: true,
                    onSuccess: () => onOpenChange(false),
                    onFinish: () => setSubmitting(false),
                },
            );
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>
                            {targetBill
                                ? `Tambah Menu ke ${targetBill.order_number}`
                                : 'Buat Open Bill / Pesanan Baru'}
                        </DialogTitle>
                        <DialogDescription>
                            Pesanan otomatis masuk ke Layar Antrean Dapur.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-3.5 py-4">
                        {!targetBill && (
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="grid gap-1.5">
                                    <Label>Tipe Pesanan</Label>
                                    <Select
                                        value={orderType}
                                        onValueChange={(v) =>
                                            setOrderType(v as FnbOrderType)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="dine_in">
                                                Dine-in (Makan di Tempat)
                                            </SelectItem>
                                            <SelectItem value="takeaway">
                                                Takeaway (Bungkus)
                                            </SelectItem>
                                            <SelectItem value="delivery">
                                                Delivery (Antar)
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {orderType === 'dine_in' ? (
                                    <div className="grid gap-1.5">
                                        <Label>Pilih Meja</Label>
                                        <Select
                                            value={tableId}
                                            onValueChange={setTableId}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">
                                                    Tanpa Meja
                                                </SelectItem>
                                                {tables.map((t) => (
                                                    <SelectItem
                                                        key={t.id}
                                                        value={String(t.id)}
                                                    >
                                                        {t.name} ({t.code})
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                ) : (
                                    <div className="grid gap-1.5">
                                        <Label>Nama Pemesan</Label>
                                        <Input
                                            value={guestName}
                                            onChange={(e) =>
                                                setGuestName(e.target.value)
                                            }
                                            placeholder="Pak Budi / GoFood"
                                        />
                                    </div>
                                )}
                            </div>
                        )}

                        {!targetBill && orderType === 'dine_in' && (
                            <div className="grid gap-1.5">
                                <Label>Nama Tamu (opsional)</Label>
                                <Input
                                    value={guestName}
                                    onChange={(e) =>
                                        setGuestName(e.target.value)
                                    }
                                    placeholder="Contoh: Keluarga Pak Andi"
                                />
                            </div>
                        )}

                        <div className="grid gap-3 sm:grid-cols-4">
                            <div className="grid gap-1.5 sm:col-span-3">
                                <Label>Menu</Label>
                                <Select
                                    value={itemId}
                                    onValueChange={setItemId}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Pilih menu" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {menuItems.map((m) => (
                                            <SelectItem
                                                key={m.id}
                                                value={String(m.id)}
                                            >
                                                {m.name} (
                                                {formatRupiah(m.sell_price)})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-1.5">
                                <Label>Qty</Label>
                                <Input
                                    type="number"
                                    min="1"
                                    value={quantity}
                                    onChange={(e) =>
                                        setQuantity(e.target.value)
                                    }
                                    required
                                />
                            </div>
                        </div>

                        {modifiers.length > 0 && (
                            <div className="grid gap-1.5">
                                <Label>Varian / Topping (opsional)</Label>
                                <div className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2">
                                    {modifiers.map((mod) => (
                                        <label
                                            key={mod.id}
                                            className="flex cursor-pointer items-center gap-2 text-xs"
                                        >
                                            <Checkbox
                                                checked={selectedModifierIds.includes(
                                                    mod.id,
                                                )}
                                                onCheckedChange={(checked) =>
                                                    toggleModifier(
                                                        mod.id,
                                                        checked === true,
                                                    )
                                                }
                                            />
                                            <span>
                                                {mod.group_name}: {mod.name}
                                                {mod.extra_price > 0
                                                    ? ` (+${formatRupiah(mod.extra_price)})`
                                                    : ''}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="grid gap-1.5">
                            <Label>Catatan Dapur (opsional)</Label>
                            <Input
                                value={kitchenNote}
                                onChange={(e) => setKitchenNote(e.target.value)}
                                placeholder="Contoh: Jangan pakai seledri, kuah pisah"
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            disabled={submitting || !itemId}
                        >
                            {targetBill
                                ? 'Tambahkan ke Bill'
                                : 'Buat Open Bill'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
