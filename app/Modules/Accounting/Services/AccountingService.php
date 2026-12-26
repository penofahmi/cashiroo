<?php

namespace App\Modules\Accounting\Services;

use App\Core\Models\Outlet;
use App\Core\Models\StockPurchase;
use App\Core\Models\Transaction;
use App\Models\User;
use App\Modules\Accounting\Models\AccountingAccount;
use App\Modules\Accounting\Models\JournalEntry;
use App\Modules\Finance\Models\FinanceTransaction;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AccountingService
{
    public function ensureDefaultCoa(Outlet $outlet): void
    {
        if (AccountingAccount::query()->where('outlet_id', $outlet->id)->exists()) {
            return;
        }

        $defaults = [
            ['code' => '1101', 'name' => 'Kas Toko & Laci Kasir', 'type' => 'asset', 'normal_balance' => 'debit'],
            ['code' => '1102', 'name' => 'Bank & Dompet QRIS', 'type' => 'asset', 'normal_balance' => 'debit'],
            ['code' => '1103', 'name' => 'Piutang Usaha / Kasbon', 'type' => 'asset', 'normal_balance' => 'debit'],
            ['code' => '1104', 'name' => 'Persediaan Barang Dagang', 'type' => 'asset', 'normal_balance' => 'debit'],
            ['code' => '1201', 'name' => 'Peralatan & Inventaris', 'type' => 'asset', 'normal_balance' => 'debit'],
            ['code' => '2101', 'name' => 'Hutang Usaha / Supplier', 'type' => 'liability', 'normal_balance' => 'credit'],
            ['code' => '3101', 'name' => 'Modal Pemilik', 'type' => 'equity', 'normal_balance' => 'credit'],
            ['code' => '3102', 'name' => 'Laba Ditahan', 'type' => 'equity', 'normal_balance' => 'credit'],
            ['code' => '4101', 'name' => 'Pendapatan Penjualan', 'type' => 'revenue', 'normal_balance' => 'credit'],
            ['code' => '4102', 'name' => 'Pendapatan Lain-lain', 'type' => 'revenue', 'normal_balance' => 'credit'],
            ['code' => '5101', 'name' => 'Harga Pokok Penjualan (HPP)', 'type' => 'expense', 'normal_balance' => 'debit'],
            ['code' => '5201', 'name' => 'Beban Operasional Umum', 'type' => 'expense', 'normal_balance' => 'debit'],
            ['code' => '5202', 'name' => 'Beban Gaji & Komisi', 'type' => 'expense', 'normal_balance' => 'debit'],
            ['code' => '5203', 'name' => 'Beban Listrik, Air & Sewa', 'type' => 'expense', 'normal_balance' => 'debit'],
        ];

        foreach ($defaults as $row) {
            AccountingAccount::query()->create([
                'outlet_id' => $outlet->id,
                'code' => $row['code'],
                'name' => $row['name'],
                'type' => $row['type'],
                'normal_balance' => $row['normal_balance'],
                'is_system' => true,
                'is_active' => true,
            ]);
        }
    }

    /**
     * @param  array<int, array{accounting_account_id: int, debit: float|int, credit: float|int, description?: string|null}>  $lines
     */
    public function postJournal(
        Outlet $outlet,
        string $entryDate,
        string $description,
        array $lines,
        string $sourceType = 'manual',
        ?int $sourceId = null,
        ?User $user = null,
    ): JournalEntry {
        $cleaned = [];
        $totalDebit = 0.0;
        $totalCredit = 0.0;

        foreach ($lines as $line) {
            $debit = round((float) ($line['debit'] ?? 0), 2);
            $credit = round((float) ($line['credit'] ?? 0), 2);

            if ($debit < 0 || $credit < 0) {
                throw ValidationException::withMessages([
                    'lines' => 'Nominal debit dan kredit tidak boleh negatif.',
                ]);
            }

            if ($debit === 0.0 && $credit === 0.0) {
                continue;
            }

            if ($debit > 0 && $credit > 0) {
                throw ValidationException::withMessages([
                    'lines' => 'Satu baris jurnal hanya boleh mengisi debit ATAU kredit.',
                ]);
            }

            $totalDebit = round($totalDebit + $debit, 2);
            $totalCredit = round($totalCredit + $credit, 2);

            $cleaned[] = [
                'accounting_account_id' => (int) $line['accounting_account_id'],
                'description' => $line['description'] ?? null,
                'debit' => $debit,
                'credit' => $credit,
            ];
        }

        if (count($cleaned) < 2) {
            throw ValidationException::withMessages([
                'lines' => 'Jurnal double-entry minimal membutuhkan 2 baris akun.',
            ]);
        }

        if ($totalDebit <= 0 || abs($totalDebit - $totalCredit) > 0.01) {
            throw ValidationException::withMessages([
                'lines' => 'Total Debit dan Total Kredit harus seimbang (balanced) dan lebih dari 0.',
            ]);
        }

        $accountIds = array_unique(array_column($cleaned, 'accounting_account_id'));
        $validCount = AccountingAccount::query()
            ->where('outlet_id', $outlet->id)
            ->whereIn('id', $accountIds)
            ->count();

        if ($validCount !== count($accountIds)) {
            throw ValidationException::withMessages([
                'lines' => 'Terdapat akun COA yang tidak valid untuk outlet ini.',
            ]);
        }

        return DB::transaction(function () use ($outlet, $entryDate, $description, $cleaned, $totalDebit, $totalCredit, $sourceType, $sourceId, $user): JournalEntry {
            $entry = JournalEntry::query()->create([
                'outlet_id' => $outlet->id,
                'user_id' => $user?->id ?? auth()->id(),
                'entry_number' => 'JRN-'.now()->format('Ymd-His').'-'.strtoupper(Str::random(3)),
                'entry_date' => $entryDate,
                'description' => $description,
                'source_type' => $sourceType,
                'source_id' => $sourceId,
                'total_debit' => $totalDebit,
                'total_credit' => $totalCredit,
                'status' => 'posted',
            ]);

            foreach ($cleaned as $line) {
                $entry->lines()->create($line);
            }

            return $entry->load('lines.account');
        });
    }

    public function reverseJournal(JournalEntry $journal, ?User $user = null): JournalEntry
    {
        if ($journal->status === 'reversed') {
            throw ValidationException::withMessages([
                'journal' => 'Jurnal ini sudah pernah dibalik (reversed).',
            ]);
        }

        $journal->loadMissing('lines', 'outlet');

        $reversedLines = $journal->lines->map(fn ($line): array => [
            'accounting_account_id' => $line->accounting_account_id,
            'description' => 'Pembalik: '.($line->description ?: $journal->description),
            'debit' => $line->credit,
            'credit' => $line->debit,
        ])->all();

        return DB::transaction(function () use ($journal, $reversedLines, $user): JournalEntry {
            $reversal = $this->postJournal(
                outlet: $journal->outlet,
                entryDate: now()->toDateString(),
                description: "Jurnal Pembalik atas {$journal->entry_number}",
                lines: $reversedLines,
                sourceType: 'reversal',
                sourceId: $journal->id,
                user: $user,
            );

            $journal->update(['status' => 'reversed']);

            return $reversal;
        });
    }

    /**
     * @return array{sales_posted: int, purchases_posted: int}
     */
    public function syncFromPosAndPurchases(Outlet $outlet, ?User $user = null): array
    {
        $this->ensureDefaultCoa($outlet);

        $coaByCode = AccountingAccount::query()
            ->where('outlet_id', $outlet->id)
            ->pluck('id', 'code');

        $kasId = $coaByCode['1101'] ?? null;
        $bankId = $coaByCode['1102'] ?? $kasId;
        $piutangId = $coaByCode['1103'] ?? $kasId;
        $persediaanId = $coaByCode['1104'] ?? null;
        $penjualanId = $coaByCode['4101'] ?? null;
        $hppId = $coaByCode['5101'] ?? null;

        if (! $kasId || ! $penjualanId) {
            return ['sales_posted' => 0, 'purchases_posted' => 0];
        }

        $postedSaleIds = JournalEntry::query()
            ->where('outlet_id', $outlet->id)
            ->where('source_type', 'pos_sale')
            ->pluck('source_id')
            ->filter()
            ->all();

        $sales = Transaction::query()
            ->where('outlet_id', $outlet->id)
            ->where('status', 'completed')
            ->when(count($postedSaleIds) > 0, fn ($q) => $q->whereNotIn('id', $postedSaleIds))
            ->with(['items', 'payments'])
            ->orderBy('transacted_at')
            ->limit(100)
            ->get();

        $salesPosted = 0;

        foreach ($sales as $sale) {
            if ($sale->total_amount <= 0) {
                continue;
            }

            $lines = [];
            $remainingToAllocate = round($sale->total_amount, 2);

            foreach ($sale->payments as $payment) {
                if ($remainingToAllocate <= 0) {
                    break;
                }

                $alloc = min($remainingToAllocate, round($payment->amount, 2));

                if ($alloc <= 0) {
                    continue;
                }

                $debitAccount = match ($payment->method) {
                    'qris', 'transfer' => $bankId,
                    'kasbon' => $piutangId,
                    default => $kasId,
                };

                $lines[] = [
                    'accounting_account_id' => $debitAccount,
                    'debit' => $alloc,
                    'credit' => 0,
                    'description' => "Penerimaan {$payment->method} ({$sale->invoice_number})",
                ];

                $remainingToAllocate = round($remainingToAllocate - $alloc, 2);
            }

            if ($remainingToAllocate > 0) {
                $lines[] = [
                    'accounting_account_id' => $kasId,
                    'debit' => $remainingToAllocate,
                    'credit' => 0,
                    'description' => "Penerimaan kas ({$sale->invoice_number})",
                ];
            }

            $lines[] = [
                'accounting_account_id' => $penjualanId,
                'debit' => 0,
                'credit' => round($sale->total_amount, 2),
                'description' => "Penjualan POS {$sale->invoice_number}",
            ];

            $cogs = round(
                $sale->items->sum(fn ($item): float => (float) $item->quantity * (float) $item->unit_cost),
                2,
            );

            if ($cogs > 0 && $hppId && $persediaanId) {
                $lines[] = [
                    'accounting_account_id' => $hppId,
                    'debit' => $cogs,
                    'credit' => 0,
                    'description' => "HPP {$sale->invoice_number}",
                ];
                $lines[] = [
                    'accounting_account_id' => $persediaanId,
                    'debit' => 0,
                    'credit' => $cogs,
                    'description' => "Pengurangan stok {$sale->invoice_number}",
                ];
            }

            $this->postJournal(
                outlet: $outlet,
                entryDate: ($sale->transacted_at ?? now())->toDateString(),
                description: "Auto-Jurnal Penjualan POS {$sale->invoice_number}",
                lines: $lines,
                sourceType: 'pos_sale',
                sourceId: $sale->id,
                user: $user,
            );

            $salesPosted++;
        }

        $postedPurchaseIds = JournalEntry::query()
            ->where('outlet_id', $outlet->id)
            ->where('source_type', 'stock_purchase')
            ->pluck('source_id')
            ->filter()
            ->all();

        $purchases = StockPurchase::query()
            ->where('outlet_id', $outlet->id)
            ->when(count($postedPurchaseIds) > 0, fn ($q) => $q->whereNotIn('id', $postedPurchaseIds))
            ->orderBy('purchased_at')
            ->limit(100)
            ->get();

        $purchasesPosted = 0;

        if ($persediaanId) {
            foreach ($purchases as $purchase) {
                if ($purchase->total_amount <= 0) {
                    continue;
                }

                $this->postJournal(
                    outlet: $outlet,
                    entryDate: ($purchase->purchased_at ?? now())->toDateString(),
                    description: "Auto-Jurnal Kulakan {$purchase->reference_no}",
                    lines: [
                        [
                            'accounting_account_id' => $persediaanId,
                            'debit' => $purchase->total_amount,
                            'credit' => 0,
                            'description' => "Pembelian stok {$purchase->reference_no}",
                        ],
                        [
                            'accounting_account_id' => $kasId,
                            'debit' => 0,
                            'credit' => $purchase->total_amount,
                            'description' => "Kas keluar kulakan {$purchase->reference_no}",
                        ],
                    ],
                    sourceType: 'stock_purchase',
                    sourceId: $purchase->id,
                    user: $user,
                );

                $purchasesPosted++;
            }
        }

        return [
            'sales_posted' => $salesPosted,
            'purchases_posted' => $purchasesPosted,
        ];
    }

    public function postFromFinanceTransaction(Outlet $outlet, FinanceTransaction $tx, ?User $user = null): ?JournalEntry
    {
        if (! $outlet->hasModule('accounting') || $tx->amount <= 0) {
            return null;
        }

        $this->ensureDefaultCoa($outlet);

        $coaByCode = AccountingAccount::query()
            ->where('outlet_id', $outlet->id)
            ->pluck('id', 'code');

        $kasId = $coaByCode['1101'] ?? null;
        $bankId = $coaByCode['1102'] ?? $kasId;
        $otherRevId = $coaByCode['4102'] ?? null;
        $expenseId = match ($tx->category) {
            'Gaji & Komisi' => $coaByCode['5202'] ?? ($coaByCode['5201'] ?? null),
            'Listrik, Air & Sewa' => $coaByCode['5203'] ?? ($coaByCode['5201'] ?? null),
            default => $coaByCode['5201'] ?? null,
        };

        $tx->loadMissing(['account', 'targetAccount']);
        $sourceAssetId = $tx->account?->account_type === 'cash' ? $kasId : $bankId;

        if (! $sourceAssetId) {
            return null;
        }

        if ($tx->type === 'in' && $otherRevId) {
            return $this->postJournal(
                outlet: $outlet,
                entryDate: ($tx->transacted_at ?? now())->toDateString(),
                description: "Kas Masuk ({$tx->category}): ".($tx->description ?: $tx->reference_number),
                lines: [
                    ['accounting_account_id' => $sourceAssetId, 'debit' => $tx->amount, 'credit' => 0],
                    ['accounting_account_id' => $otherRevId, 'debit' => 0, 'credit' => $tx->amount],
                ],
                sourceType: 'finance_cashflow',
                sourceId: $tx->id,
                user: $user,
            );
        }

        if ($tx->type === 'out' && $expenseId) {
            return $this->postJournal(
                outlet: $outlet,
                entryDate: ($tx->transacted_at ?? now())->toDateString(),
                description: "Kas Keluar ({$tx->category}): ".($tx->description ?: $tx->reference_number),
                lines: [
                    ['accounting_account_id' => $expenseId, 'debit' => $tx->amount, 'credit' => 0],
                    ['accounting_account_id' => $sourceAssetId, 'debit' => 0, 'credit' => $tx->amount],
                ],
                sourceType: 'finance_cashflow',
                sourceId: $tx->id,
                user: $user,
            );
        }

        if ($tx->type === 'transfer' && $tx->targetAccount) {
            $targetAssetId = $tx->targetAccount->account_type === 'cash' ? $kasId : $bankId;

            if ($targetAssetId && $targetAssetId !== $sourceAssetId) {
                return $this->postJournal(
                    outlet: $outlet,
                    entryDate: ($tx->transacted_at ?? now())->toDateString(),
                    description: "Transfer {$tx->account?->name} ke {$tx->targetAccount->name}",
                    lines: [
                        ['accounting_account_id' => $targetAssetId, 'debit' => $tx->amount, 'credit' => 0],
                        ['accounting_account_id' => $sourceAssetId, 'debit' => 0, 'credit' => $tx->amount],
                    ],
                    sourceType: 'finance_cashflow',
                    sourceId: $tx->id,
                    user: $user,
                );
            }
        }

        return null;
    }
}
