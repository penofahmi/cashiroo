import { Head } from '@inertiajs/react';
import { Truck, Users } from 'lucide-react';
import { PageHeader } from '@/components/common/page-header';
import { ContactListCard } from '@/components/contacts/contact-list-card';
import type { ContactRecord } from '@/types';

export default function ContactsIndex({
    customers,
    suppliers,
}: {
    customers: ContactRecord[];
    suppliers: ContactRecord[];
}) {
    return (
        <>
            <Head title="Pelanggan & Supplier" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Pelanggan & Supplier"
                    description="Data kontak pelanggan untuk kasir/struk WA/kasbon serta daftar supplier kulakan."
                />

                <div className="grid gap-6 lg:grid-cols-2">
                    <ContactListCard
                        title="Pelanggan"
                        description="Dipakai di POS, kirim struk WA, kasbon kelontong, & riwayat servis bengkel."
                        icon={Users}
                        items={customers}
                        createUrl="/contacts/customers"
                        deleteUrlPrefix="/contacts/customers"
                        namePlaceholder="Bu Siti"
                        phoneLabel="No. WA"
                        emptyPhoneLabel="Tanpa nomor WA"
                    />

                    <ContactListCard
                        title="Supplier"
                        description="Daftar agen, distributor, atau pemasok barang toko."
                        icon={Truck}
                        items={suppliers}
                        createUrl="/contacts/suppliers"
                        deleteUrlPrefix="/contacts/suppliers"
                        namePlaceholder="Agen Grosir"
                        phoneLabel="Telepon"
                        emptyPhoneLabel="Tanpa telepon"
                    />
                </div>
            </div>
        </>
    );
}

ContactsIndex.layout = {
    breadcrumbs: [{ title: 'Pelanggan & Supplier', href: '/contacts' }],
};
