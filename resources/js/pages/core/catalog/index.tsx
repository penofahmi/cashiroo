import { Head } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { CatalogCategoriesCard } from '@/components/catalog/catalog-categories-card';
import { CatalogItemsCard } from '@/components/catalog/catalog-items-card';
import { ItemFormDialog } from '@/components/catalog/item-form-dialog';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import type { CatalogItem, CategoryDetail } from '@/types';

export default function CatalogIndex({
    categories,
    items,
}: {
    categories: CategoryDetail[];
    items: CatalogItem[];
}) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<CatalogItem | null>(null);

    return (
        <>
            <Head title="Katalog Produk & Jasa" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Katalog Produk & Jasa"
                    description="Kelola barang dagangan (potong stok) maupun layanan jasa (tanpa stok) per outlet."
                    actions={
                        <Button
                            onClick={() => {
                                setEditingItem(null);
                                setModalOpen(true);
                            }}
                        >
                            <Plus className="mr-2 size-4" />
                            Tambah Produk / Jasa
                        </Button>
                    }
                />

                <div className="grid gap-6 lg:grid-cols-3">
                    <CatalogItemsCard
                        items={items}
                        onEdit={(item) => {
                            setEditingItem(item);
                            setModalOpen(true);
                        }}
                    />
                    <CatalogCategoriesCard categories={categories} />
                </div>

                <ItemFormDialog
                    open={modalOpen}
                    onOpenChange={setModalOpen}
                    editingItem={editingItem}
                    categories={categories}
                />
            </div>
        </>
    );
}

CatalogIndex.layout = {
    breadcrumbs: [{ title: 'Katalog Produk & Jasa', href: '/catalog' }],
};
