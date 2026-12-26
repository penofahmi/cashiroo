import { router, useForm } from '@inertiajs/react';
import { FolderPlus, Trash2 } from 'lucide-react';
import InputError from '@/components/input-error';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { CategoryDetail } from '@/types';

export function CatalogCategoriesCard({
    categories,
}: {
    categories: CategoryDetail[];
}) {
    const catForm = useForm({ name: '', type: 'all' });

    const submitCategory = (e: React.FormEvent) => {
        e.preventDefault();
        catForm.post('/catalog/categories', {
            preserveScroll: true,
            onSuccess: () => catForm.reset('name'),
        });
    };

    return (
        <Card className="h-fit">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <FolderPlus className="size-4 text-primary" />
                    Kategori ({categories.length})
                </CardTitle>
                <CardDescription>
                    Kelompokkan item agar cepat dicari di kasir.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <form onSubmit={submitCategory} className="space-y-3">
                    <div className="grid gap-1.5">
                        <Label htmlFor="cat-name">Nama Kategori</Label>
                        <Input
                            id="cat-name"
                            value={catForm.data.name}
                            onChange={(e) =>
                                catForm.setData('name', e.target.value)
                            }
                            placeholder="Contoh: Minuman Dingin / Oli Mesin"
                            required
                        />
                        <InputError message={catForm.errors.name} />
                    </div>
                    <div className="grid gap-1.5">
                        <Label>Tipe</Label>
                        <Select
                            value={catForm.data.type}
                            onValueChange={(v) => catForm.setData('type', v)}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua</SelectItem>
                                <SelectItem value="product">
                                    Produk Fisik
                                </SelectItem>
                                <SelectItem value="service">
                                    Layanan / Jasa
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <Button
                        type="submit"
                        size="sm"
                        className="w-full"
                        disabled={catForm.processing}
                    >
                        Tambah Kategori
                    </Button>
                </form>

                <div className="space-y-2">
                    {categories.map((cat) => (
                        <div
                            key={cat.id}
                            className="flex items-center justify-between rounded-md border px-3 py-2 text-xs"
                        >
                            <div>
                                <p className="font-medium">{cat.name}</p>
                                <p className="text-muted-foreground">
                                    {cat.items_count} item
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-7 text-destructive"
                                onClick={() =>
                                    router.delete(
                                        `/catalog/categories/${cat.id}`,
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
