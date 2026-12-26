<?php

namespace Tests\Feature;

use App\Core\Models\CashMovement;
use App\Core\Models\Item;
use App\Core\Models\Outlet;
use App\Models\User;
use App\Modules\Accounting\Models\AccountingAccount;
use App\Modules\Accounting\Models\JournalEntry;
use App\Modules\Finance\Models\FinanceAccount;
use App\Modules\Finance\Models\FinanceDebt;
use Database\Seeders\CashirooSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FinanceAndAccountingModuleTest extends TestCase
{
    use RefreshDatabase;

    public function test_finance_and_full_double_entry_accounting_lifecycle(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();

        // Guarded before enabling
        $this->actingAs($owner)->get('/modules/finance/cashflow')->assertForbidden();
        $this->actingAs($owner)->get('/modules/accounting/coa')->assertForbidden();

        // Enable finance then accounting (accounting depends on finance)
        $this->actingAs($owner)->post('/modules/finance/toggle', ['is_enabled' => true])->assertRedirect();
        $this->actingAs($owner)->post('/modules/accounting/toggle', ['is_enabled' => true])->assertRedirect();

        // Visit cashflow -> auto-seeds 3 default wallets
        $this->actingAs($owner)->get('/modules/finance/cashflow')->assertOk();
        $this->assertSame(3, FinanceAccount::query()->count());

        $kas = FinanceAccount::query()->where('code', 'KAS-01')->firstOrFail();

        // Create custom bank account with Rp 1.000.000 opening balance
        $this->actingAs($owner)->post('/modules/finance/accounts', [
            'code' => 'BCA-01',
            'name' => 'Bank BCA Utama',
            'account_type' => 'bank',
            'account_number' => '888123456',
            'opening_balance' => 1000000,
        ])->assertRedirect();

        $bca = FinanceAccount::query()->where('code', 'BCA-01')->firstOrFail();
        $this->assertEquals(1000000.0, $bca->current_balance);

        // Record income Rp 500.000 into Kas, expense Rp 150.000 from Kas, transfer Rp 200.000 Kas -> BCA
        $this->actingAs($owner)->post('/modules/finance/transactions', [
            'finance_account_id' => $kas->id,
            'type' => 'in',
            'category' => 'Pendapatan Lain-lain',
            'amount' => 500000,
            'description' => 'Sewa parkir halaman',
        ])->assertRedirect();

        $this->actingAs($owner)->post('/modules/finance/transactions', [
            'finance_account_id' => $kas->id,
            'type' => 'out',
            'category' => 'Listrik, Air & Sewa',
            'amount' => 150000,
            'description' => 'Token listrik toko',
        ])->assertRedirect();

        $this->actingAs($owner)->post('/modules/finance/transactions', [
            'finance_account_id' => $kas->id,
            'target_account_id' => $bca->id,
            'type' => 'transfer',
            'category' => 'Setor Kas ke Bank',
            'amount' => 200000,
            'description' => 'Setoran harian',
        ])->assertRedirect();

        // Kas = 0 + 500k - 150k - 200k = 150k; BCA = 1.000k + 200k = 1.200k
        $this->assertEquals(150000.0, $kas->fresh()->current_balance);
        $this->assertEquals(1200000.0, $bca->fresh()->current_balance);

        // Supplier debt Rp 500.000 -> pay Rp 200.000 from BCA -> partial Rp 300.000 remaining
        $this->actingAs($owner)->post('/modules/finance/debts', [
            'debt_type' => 'payable',
            'party_name' => 'PT Distribusi Jaya',
            'total_amount' => 500000,
            'due_date' => now()->addDays(14)->toDateString(),
        ])->assertRedirect();

        $debt = FinanceDebt::query()->latest()->firstOrFail();

        $this->actingAs($owner)->post("/modules/finance/debts/{$debt->id}/pay", [
            'finance_account_id' => $bca->id,
            'amount' => 200000,
            'notes' => 'Cicilan pertama',
        ])->assertRedirect();

        $debt->refresh();
        $this->assertSame('partial', $debt->status);
        $this->assertEquals(300000.0, $debt->remaining_amount);
        $this->assertEquals(1000000.0, $bca->fresh()->current_balance);

        // Record an operational shift expense to ensure CashMovement::happened_at is aggregated in P&L
        $outlet = Outlet::query()->firstOrFail();
        CashMovement::query()->create([
            'outlet_id' => $outlet->id,
            'user_id' => $owner->id,
            'type' => 'out',
            'category' => 'Beli Es Batu',
            'amount' => 25000,
            'description' => 'Keperluan shift pagi',
            'happened_at' => now(),
        ]);

        // Profit & Loss page loads with shift expenses included
        $this->actingAs($owner)
            ->get('/modules/finance/profit-loss')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('modules/finance/profit-loss')
                ->where('report.shift_expenses', 25000),
            );

        // Accounting COA page loads (14 seeded accounts)
        $this->actingAs($owner)->get('/modules/accounting/coa')->assertOk();
        $this->assertSame(14, AccountingAccount::query()->count());

        // Add custom COA account
        $this->actingAs($owner)->post('/modules/accounting/coa', [
            'code' => '5204',
            'name' => 'Beban Promosi & Iklan',
            'type' => 'expense',
            'normal_balance' => 'debit',
        ])->assertRedirect();

        $kasCoa = AccountingAccount::query()->where('code', '1101')->firstOrFail();
        $modalCoa = AccountingAccount::query()->where('code', '3101')->firstOrFail();

        // Unbalanced journal must fail validation
        $this->actingAs($owner)->post('/modules/accounting/journals', [
            'entry_date' => now()->toDateString(),
            'description' => 'Jurnal tidak seimbang',
            'lines' => [
                ['accounting_account_id' => $kasCoa->id, 'debit' => 100000, 'credit' => 0],
                ['accounting_account_id' => $modalCoa->id, 'debit' => 0, 'credit' => 90000],
            ],
        ])->assertSessionHasErrors('lines');

        // Balanced manual journal succeeds
        $this->actingAs($owner)->post('/modules/accounting/journals', [
            'entry_date' => now()->toDateString(),
            'description' => 'Setoran modal awal pemilik',
            'lines' => [
                ['accounting_account_id' => $kasCoa->id, 'debit' => 5000000, 'credit' => 0],
                ['accounting_account_id' => $modalCoa->id, 'debit' => 0, 'credit' => 5000000],
            ],
        ])->assertRedirect();

        $manualJournal = JournalEntry::query()->where('source_type', 'manual')->latest()->firstOrFail();
        $this->assertEquals(5000000.0, $manualJournal->total_debit);
        $this->assertEquals(5000000.0, $manualJournal->total_credit);

        // Perform a POS checkout then sync POS -> Accounting journals
        $item = Item::query()->where('sku', 'SMB-002')->firstOrFail();
        $this->actingAs($owner)->postJson('/pos/checkout', [
            'items' => [
                ['item_id' => $item->id, 'quantity' => 2],
            ],
            'payments' => [
                ['method' => 'cash', 'amount' => $item->sell_price * 2],
            ],
        ])->assertOk();

        $this->actingAs($owner)->post('/modules/accounting/journals/sync-pos')->assertRedirect();
        $this->assertSame(1, JournalEntry::query()->where('source_type', 'pos_sale')->count());

        // Second sync is idempotent (no duplicate journals)
        $this->actingAs($owner)->post('/modules/accounting/journals/sync-pos')->assertRedirect();
        $this->assertSame(1, JournalEntry::query()->where('source_type', 'pos_sale')->count());

        // Reverse manual journal creates a reversal entry and marks original reversed
        $this->actingAs($owner)->post("/modules/accounting/journals/{$manualJournal->id}/reverse")->assertRedirect();
        $this->assertSame('reversed', $manualJournal->fresh()->status);
        $this->assertSame(1, JournalEntry::query()->where('source_type', 'reversal')->count());

        // Journals & Ledger / Trial Balance / Balance Sheet load cleanly and stay balanced
        $this->actingAs($owner)->get('/modules/accounting/journals')->assertOk();
        $this->actingAs($owner)
            ->get('/modules/accounting/ledger')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('modules/accounting/ledger')
                ->where('trialBalance.is_balanced', true)
                ->where('balanceSheet.is_balanced', true),
            );
    }
}
