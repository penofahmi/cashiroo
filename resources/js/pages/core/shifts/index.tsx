import { Head } from '@inertiajs/react';
import { useState } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { ActiveShiftCard } from '@/components/shifts/active-shift-card';
import { CashMovementFormCard } from '@/components/shifts/cash-movement-form-card';
import { CloseShiftDialog } from '@/components/shifts/close-shift-dialog';
import { ShiftHistorySection } from '@/components/shifts/shift-history-section';
import type {
    ActiveShiftSummary,
    CashMovementRecord,
    ShiftHistoryRecord,
} from '@/types';

export default function ShiftsIndex({
    activeShift,
    movements,
    shiftHistory,
}: {
    activeShift: ActiveShiftSummary | null;
    movements: CashMovementRecord[];
    shiftHistory: ShiftHistoryRecord[];
}) {
    const [closeOpen, setCloseOpen] = useState(false);

    return (
        <>
            <Head title="Shift Kasir & Kas Operasional" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Shift Kasir & Kas Operasional"
                    description="Kelola modal awal laci kasir, catat pengeluaran operasional harian, dan hitung selisih uang saat tutup shift."
                />

                <div className="grid gap-6 lg:grid-cols-3">
                    <ActiveShiftCard
                        activeShift={activeShift}
                        onRequestClose={() => setCloseOpen(true)}
                    />
                    <CashMovementFormCard />
                </div>

                <ShiftHistorySection
                    movements={movements}
                    shiftHistory={shiftHistory}
                />

                <CloseShiftDialog
                    open={closeOpen}
                    onOpenChange={setCloseOpen}
                    activeShift={activeShift}
                />
            </div>
        </>
    );
}

ShiftsIndex.layout = {
    breadcrumbs: [{ title: 'Shift Kasir & Kas', href: '/shifts' }],
};
