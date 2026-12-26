<?php

namespace App\Modules\Finance\Services;

use App\Core\Models\Outlet;
use App\Models\User;
use App\Modules\Accounting\Services\AccountingService;
use App\Modules\Finance\Models\FinanceAccount;
use App\Modules\Finance\Models\FinanceTransaction;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class FinanceService
{
    public function __construct(
        protected AccountingService $accountingService,
    ) {}

    public function ensureDefaultAccounts(Outlet $outlet): void
    {
        if (FinanceAccount::query()->where('outlet_id', $outlet->id)->exists()) {
            return;
        }

        $defaults = [
            ['code' => 'KAS-01', 'name' => 'Kas Laci Kasir', 'account_type' => 'cash', 'is_default' => true],
            ['code' => 'QRIS-01', 'name' => 'Dompet QRIS', 'account_type' => 'qris', 'is_default' => false],
            ['code' => 'BANK-01', 'name' => 'Rekening Bank Utama', 'account_type' => 'bank', 'is_default' => false],
        ];

        foreach ($defaults as $row) {
            FinanceAccount::query()->create([
                'outlet_id' => $outlet->id,
                'code' => $row['code'],
                'name' => $row['name'],
                'account_type' => $row['account_type'],
                'opening_balance' => 0,
                'current_balance' => 0,
                'is_default' => $row['is_default'],
                'is_active' => true,
            ]);
        }
    }

    /**
     * @param  array{finance_account_id: int, target_account_id?: int|null, type: string, category: string, amount: float|int, transacted_at?: string|null, description?: string|null, meta?: array<string, mixed>|null}  $data
     */
    public function recordTransaction(Outlet $outlet, array $data, ?User $user = null): FinanceTransaction
    {
        $amount = round((float) $data['amount'], 2);

        if ($amount <= 0) {
            throw ValidationException::withMessages([
                'amount' => 'Nominal transaksi harus lebih dari 0.',
            ]);
        }

        $tx = DB::transaction(function () use ($outlet, $data, $amount, $user): FinanceTransaction {
            $source = FinanceAccount::query()
                ->where('outlet_id', $outlet->id)
                ->lockForUpdate()
                ->findOrFail($data['finance_account_id']);

            $target = null;

            if ($data['type'] === 'transfer') {
                if (empty($data['target_account_id']) || (int) $data['target_account_id'] === $source->id) {
                    throw ValidationException::withMessages([
                        'target_account_id' => 'Pilih dompet/rekening tujuan yang berbeda.',
                    ]);
                }

                $target = FinanceAccount::query()
                    ->where('outlet_id', $outlet->id)
                    ->lockForUpdate()
                    ->findOrFail($data['target_account_id']);

                $source->decrement('current_balance', $amount);
                $target->increment('current_balance', $amount);
            } elseif ($data['type'] === 'in') {
                $source->increment('current_balance', $amount);
            } else {
                $source->decrement('current_balance', $amount);
            }

            return FinanceTransaction::query()->create([
                'outlet_id' => $outlet->id,
                'finance_account_id' => $source->id,
                'target_account_id' => $target?->id,
                'user_id' => $user?->id ?? auth()->id(),
                'reference_number' => 'FIN-'.now()->format('Ymd-His').'-'.strtoupper(Str::random(3)),
                'type' => $data['type'],
                'category' => $data['category'],
                'amount' => $amount,
                'transacted_at' => $data['transacted_at'] ?? now(),
                'description' => $data['description'] ?? null,
                'meta' => $data['meta'] ?? null,
            ]);
        });

        $this->accountingService->postFromFinanceTransaction($outlet, $tx, $user);

        return $tx;
    }
}
