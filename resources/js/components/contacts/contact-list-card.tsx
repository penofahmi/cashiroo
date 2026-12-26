import { router, useForm } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ContactRecord } from '@/types';

type ContactListCardProps = {
    title: string;
    description: string;
    icon: LucideIcon;
    items: ContactRecord[];
    createUrl: string;
    deleteUrlPrefix: string;
    namePlaceholder: string;
    phoneLabel: string;
    emptyPhoneLabel: string;
};

export function ContactListCard({
    title,
    description,
    icon: Icon,
    items,
    createUrl,
    deleteUrlPrefix,
    namePlaceholder,
    phoneLabel,
    emptyPhoneLabel,
}: ContactListCardProps) {
    const form = useForm({ name: '', phone: '', address: '' });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(createUrl, {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <Icon className="size-4 text-primary" />
                    {title} ({items.length})
                </CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <form
                    onSubmit={handleSubmit}
                    className="grid gap-2 sm:grid-cols-3"
                >
                    <div className="grid gap-1">
                        <Label className="text-xs">Nama</Label>
                        <Input
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            placeholder={namePlaceholder}
                            required
                        />
                    </div>
                    <div className="grid gap-1">
                        <Label className="text-xs">{phoneLabel}</Label>
                        <Input
                            value={form.data.phone}
                            onChange={(e) =>
                                form.setData('phone', e.target.value)
                            }
                            placeholder="0812..."
                        />
                    </div>
                    <div className="flex items-end">
                        <Button
                            type="submit"
                            size="sm"
                            className="h-9 w-full"
                            disabled={form.processing}
                        >
                            Tambah
                        </Button>
                    </div>
                </form>

                <div className="space-y-2">
                    {items.map((contact) => (
                        <div
                            key={contact.id}
                            className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs"
                        >
                            <div>
                                <p className="font-semibold">{contact.name}</p>
                                <p className="text-muted-foreground">
                                    {contact.phone ?? emptyPhoneLabel}
                                    {contact.address
                                        ? ` · ${contact.address}`
                                        : ''}
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-7 text-destructive"
                                onClick={() =>
                                    router.delete(
                                        `${deleteUrlPrefix}/${contact.id}`,
                                        { preserveScroll: true },
                                    )
                                }
                            >
                                <Trash2 className="size-3.5" />
                            </Button>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
