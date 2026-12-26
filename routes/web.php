<?php

use App\Core\Http\Controllers\AuditLogController;
use App\Core\Http\Controllers\BackupController;
use App\Core\Http\Controllers\CatalogController;
use App\Core\Http\Controllers\ContactController;
use App\Core\Http\Controllers\CopilotController;
use App\Core\Http\Controllers\DashboardController;
use App\Core\Http\Controllers\GlobalSearchController;
use App\Core\Http\Controllers\ModuleController;
use App\Core\Http\Controllers\NotificationController;
use App\Core\Http\Controllers\OutletController;
use App\Core\Http\Controllers\PosController;
use App\Core\Http\Controllers\PurchaseController;
use App\Core\Http\Controllers\ReportController;
use App\Core\Http\Controllers\RoleController;
use App\Core\Http\Controllers\ShiftController;
use App\Modules\Accounting\Http\Controllers\AccountingCoaController;
use App\Modules\Accounting\Http\Controllers\AccountingJournalController;
use App\Modules\Accounting\Http\Controllers\AccountingLedgerController;
use App\Modules\Finance\Http\Controllers\FinanceCashflowController;
use App\Modules\Finance\Http\Controllers\FinanceProfitLossController;
use App\Modules\Fnb\Http\Controllers\FnbKitchenController;
use App\Modules\Fnb\Http\Controllers\FnbTableAndOrderController;
use App\Modules\Promo\Http\Controllers\PromoCampaignController;
use App\Modules\Promo\Http\Controllers\PromoLoyaltyController;
use App\Modules\Retail\Http\Controllers\KasbonController;
use App\Modules\Retail\Http\Controllers\RetailPricingController;
use App\Modules\Retail\Http\Controllers\StockOpnameController;
use App\Modules\Staff\Http\Controllers\StaffAttendanceController;
use App\Modules\Staff\Http\Controllers\StaffPayrollController;
use App\Modules\WhatsApp\Http\Controllers\WhatsAppInboxController;
use App\Modules\WhatsApp\Http\Controllers\WhatsAppSettingsController;
use App\Modules\WhatsApp\Http\Controllers\WhatsAppWebhookController;
use App\Modules\Workshop\Http\Controllers\WorkshopCommissionController;
use App\Modules\Workshop\Http\Controllers\WorkshopVehicleController;
use App\Modules\Workshop\Http\Controllers\WorkshopWorkOrderController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::post('webhooks/whatsapp/{outletCode}', [WhatsAppWebhookController::class, 'receive'])
    ->name('webhooks.whatsapp.receive');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    // Multi-Outlet Management
    Route::post('outlets/switch', [OutletController::class, 'switch'])->name('outlets.switch');
    Route::get('outlets', [OutletController::class, 'index'])->name('outlets.index');
    Route::post('outlets', [OutletController::class, 'store'])->name('outlets.store');
    Route::put('outlets/{outlet}', [OutletController::class, 'update'])
        ->middleware('outlet.permission:core.outlets.manage')
        ->name('outlets.update');

    // Module Toggle Center
    Route::middleware('outlet.permission:core.modules.manage')->group(function () {
        Route::get('modules', [ModuleController::class, 'index'])->name('modules.index');
        Route::post('modules/{moduleKey}/toggle', [ModuleController::class, 'toggle'])->name('modules.toggle');
    });

    // Modular RBAC
    Route::middleware('outlet.permission:core.roles.manage')->group(function () {
        Route::get('roles', [RoleController::class, 'index'])->name('roles.index');
        Route::post('roles', [RoleController::class, 'store'])->name('roles.store');
        Route::put('roles/{role}', [RoleController::class, 'update'])->name('roles.update');
        Route::delete('roles/{role}', [RoleController::class, 'destroy'])->name('roles.destroy');
        Route::post('roles/assign-member', [RoleController::class, 'assignMember'])->name('roles.assign-member');
    });

    // Fase 1 — Core POS & Transactions
    Route::middleware('outlet.permission:core.pos.access')->group(function () {
        Route::get('pos', [PosController::class, 'index'])->name('pos.index');
        Route::post('pos/checkout', [PosController::class, 'checkout'])->name('pos.checkout');
        Route::get('pos/history', [PosController::class, 'history'])->name('pos.history');
    });

    Route::post('pos/transactions/{transaction}/void', [PosController::class, 'void'])
        ->middleware('outlet.permission:core.pos.void')
        ->name('pos.void');

    // Fase 1 — Master Catalog (Categories & Items)
    Route::middleware('outlet.permission:core.items.manage')->group(function () {
        Route::get('catalog', [CatalogController::class, 'index'])->name('catalog.index');
        Route::post('catalog/categories', [CatalogController::class, 'storeCategory'])->name('catalog.categories.store');
        Route::delete('catalog/categories/{category}', [CatalogController::class, 'destroyCategory'])->name('catalog.categories.destroy');
        Route::post('catalog/items', [CatalogController::class, 'storeItem'])->name('catalog.items.store');
        Route::put('catalog/items/{item}', [CatalogController::class, 'updateItem'])->name('catalog.items.update');
        Route::delete('catalog/items/{item}', [CatalogController::class, 'destroyItem'])->name('catalog.items.destroy');

        Route::get('contacts', [ContactController::class, 'index'])->name('contacts.index');
        Route::post('contacts/customers', [ContactController::class, 'storeCustomer'])->name('contacts.customers.store');
        Route::delete('contacts/customers/{customer}', [ContactController::class, 'destroyCustomer'])->name('contacts.customers.destroy');
        Route::post('contacts/suppliers', [ContactController::class, 'storeSupplier'])->name('contacts.suppliers.store');
        Route::delete('contacts/suppliers/{supplier}', [ContactController::class, 'destroySupplier'])->name('contacts.suppliers.destroy');
    });

    // Fase 1 — Stock Purchases (Kulakan)
    Route::middleware('outlet.permission:core.stock.manage')->group(function () {
        Route::get('purchases', [PurchaseController::class, 'index'])->name('purchases.index');
        Route::post('purchases', [PurchaseController::class, 'store'])->name('purchases.store');
    });

    // Fase 1 — Cash Shifts & Operational Expenses
    Route::middleware('outlet.permission:core.shifts.manage')->group(function () {
        Route::get('shifts', [ShiftController::class, 'index'])->name('shifts.index');
        Route::post('shifts/open', [ShiftController::class, 'open'])->name('shifts.open');
        Route::post('shifts/movements', [ShiftController::class, 'recordMovement'])->name('shifts.movements.store');
        Route::post('shifts/{shift}/close', [ShiftController::class, 'close'])->name('shifts.close');
    });

    // Fase 1 — Reports & Local Backup
    Route::get('reports', [ReportController::class, 'index'])
        ->middleware('outlet.permission:core.reports.view')
        ->name('reports.index');

    Route::middleware('outlet.permission:core.backup.run')->group(function () {
        Route::post('backups', [BackupController::class, 'create'])->name('backups.create');
        Route::get('backups/{filename}/download', [BackupController::class, 'download'])->name('backups.download');
    });

    // Notifications, Global Search & AI Copilot
    Route::get('search', GlobalSearchController::class)->name('search.global');
    Route::post('notifications/read-all', [NotificationController::class, 'markAllAsRead'])
        ->name('notifications.read-all');
    Route::post('notifications/{notification}/read', [NotificationController::class, 'markAsRead'])
        ->name('notifications.read');
    Route::post('copilot/ask', [CopilotController::class, 'ask'])->name('copilot.ask');

    // Live Audit Log Module
    Route::get('modules/audit-log', [AuditLogController::class, 'index'])
        ->middleware(['module:audit_log', 'outlet.permission:audit_log.view'])
        ->name('modules.audit-log.index');

    // Fase 2 — Live Retail / Kelontong Module
    Route::prefix('modules/retail')->middleware('module:retail')->group(function () {
        Route::middleware('outlet.permission:retail.multi_unit.manage')->group(function () {
            Route::get('pricing', [RetailPricingController::class, 'index'])->name('modules.retail.pricing');
            Route::post('units', [RetailPricingController::class, 'storeUnit'])->name('modules.retail.units.store');
            Route::delete('units/{unit}', [RetailPricingController::class, 'destroyUnit'])->name('modules.retail.units.destroy');
            Route::post('tiers', [RetailPricingController::class, 'storeTier'])->name('modules.retail.tiers.store');
            Route::delete('tiers/{tier}', [RetailPricingController::class, 'destroyTier'])->name('modules.retail.tiers.destroy');
        });

        Route::middleware('outlet.permission:retail.kasbon.manage')->group(function () {
            Route::get('kasbon', [KasbonController::class, 'index'])->name('modules.retail.kasbon');
            Route::post('kasbon', [KasbonController::class, 'store'])->name('modules.retail.kasbon.store');
            Route::post('kasbon/{credit}/pay', [KasbonController::class, 'pay'])->name('modules.retail.kasbon.pay');
        });

        Route::middleware('outlet.permission:retail.stock_opname.manage')->group(function () {
            Route::get('stock-opname', [StockOpnameController::class, 'index'])->name('modules.retail.stock-opname');
            Route::post('stock-opname', [StockOpnameController::class, 'store'])->name('modules.retail.stock-opname.store');
        });
    });

    // Fase 3 — Live F&B Module
    Route::prefix('modules/fnb')->middleware('module:fnb')->group(function () {
        Route::middleware('outlet.permission:fnb.tables.manage')->group(function () {
            Route::get('tables', [FnbTableAndOrderController::class, 'index'])->name('modules.fnb.tables');
            Route::post('tables', [FnbTableAndOrderController::class, 'storeTable'])->name('modules.fnb.tables.store');
            Route::delete('tables/{table}', [FnbTableAndOrderController::class, 'destroyTable'])->name('modules.fnb.tables.destroy');
            Route::post('modifiers', [FnbTableAndOrderController::class, 'storeModifier'])->name('modules.fnb.modifiers.store');
            Route::delete('modifiers/{modifier}', [FnbTableAndOrderController::class, 'destroyModifier'])->name('modules.fnb.modifiers.destroy');
        });

        Route::middleware('outlet.permission:fnb.open_bill.manage')->group(function () {
            Route::post('orders', [FnbTableAndOrderController::class, 'storeOrder'])->name('modules.fnb.orders.store');
            Route::post('orders/{order}/items', [FnbTableAndOrderController::class, 'addOrderItem'])->name('modules.fnb.orders.items.store');
            Route::post('orders/{order}/cancel', [FnbTableAndOrderController::class, 'cancelOrder'])->name('modules.fnb.orders.cancel');
            Route::post('orders/{order}/settle', [FnbTableAndOrderController::class, 'settleOrder'])->name('modules.fnb.orders.settle');
        });

        Route::middleware('outlet.permission:fnb.kitchen.view')->group(function () {
            Route::get('kitchen', [FnbKitchenController::class, 'index'])->name('modules.fnb.kitchen');
            Route::post('kitchen/{order}/status', [FnbKitchenController::class, 'updateStatus'])->name('modules.fnb.kitchen.status');
        });
    });

    // Fase 4 — Live Workshop / Bengkel Module
    Route::prefix('modules/workshop')->middleware('module:workshop')->group(function () {
        Route::middleware('outlet.permission:workshop.work_orders.manage')->group(function () {
            Route::get('work-orders', [WorkshopWorkOrderController::class, 'index'])->name('modules.workshop.work-orders');
            Route::post('work-orders', [WorkshopWorkOrderController::class, 'store'])->name('modules.workshop.work-orders.store');
            Route::post('work-orders/{workOrder}/items', [WorkshopWorkOrderController::class, 'addItem'])->name('modules.workshop.work-orders.items.store');
            Route::post('work-orders/{workOrder}/status', [WorkshopWorkOrderController::class, 'updateStatus'])->name('modules.workshop.work-orders.status');
            Route::post('work-orders/{workOrder}/settle', [WorkshopWorkOrderController::class, 'settle'])->name('modules.workshop.work-orders.settle');
        });

        Route::middleware('outlet.permission:workshop.vehicles.manage')->group(function () {
            Route::get('vehicles', [WorkshopVehicleController::class, 'index'])->name('modules.workshop.vehicles');
            Route::post('vehicles', [WorkshopVehicleController::class, 'store'])->name('modules.workshop.vehicles.store');
            Route::delete('vehicles/{vehicle}', [WorkshopVehicleController::class, 'destroy'])->name('modules.workshop.vehicles.destroy');
        });

        Route::middleware('outlet.permission:workshop.mechanics.manage')->group(function () {
            Route::get('commissions', [WorkshopCommissionController::class, 'index'])->name('modules.workshop.commissions');
            Route::post('mechanics', [WorkshopCommissionController::class, 'storeMechanic'])->name('modules.workshop.mechanics.store');
            Route::delete('mechanics/{mechanic}', [WorkshopCommissionController::class, 'destroyMechanic'])->name('modules.workshop.mechanics.destroy');
        });
    });

    // Fase 5 — Live WhatsApp Gateway Module
    Route::prefix('modules/whatsapp')->middleware('module:whatsapp')->group(function () {
        Route::middleware('outlet.permission:whatsapp.inbox.handle')->group(function () {
            Route::get('inbox', [WhatsAppInboxController::class, 'index'])->name('modules.whatsapp.inbox');
            Route::post('orders', [WhatsAppInboxController::class, 'storeOrder'])->name('modules.whatsapp.orders.store');
            Route::post('orders/{order}/status', [WhatsAppInboxController::class, 'updateStatus'])->name('modules.whatsapp.orders.status');
            Route::post('orders/{order}/convert', [WhatsAppInboxController::class, 'convertToSale'])->name('modules.whatsapp.orders.convert');
        });

        Route::post('receipts/{transaction}/send', [WhatsAppInboxController::class, 'sendReceipt'])
            ->middleware('outlet.permission:whatsapp.receipt.send')
            ->name('modules.whatsapp.receipts.send');

        Route::middleware('outlet.permission:whatsapp.settings.manage')->group(function () {
            Route::get('settings', [WhatsAppSettingsController::class, 'index'])->name('modules.whatsapp.settings');
            Route::post('settings', [WhatsAppSettingsController::class, 'update'])->name('modules.whatsapp.settings.update');
            Route::post('settings/test', [WhatsAppSettingsController::class, 'testSend'])->name('modules.whatsapp.settings.test');
        });
    });

    // Fase 6 — Live Finance Module
    Route::prefix('modules/finance')->middleware('module:finance')->group(function () {
        Route::middleware('outlet.permission:finance.cashflow.manage')->group(function () {
            Route::get('cashflow', [FinanceCashflowController::class, 'index'])->name('modules.finance.cashflow');
            Route::post('transactions', [FinanceCashflowController::class, 'storeTransaction'])->name('modules.finance.transactions.store');
            Route::post('debts', [FinanceCashflowController::class, 'storeDebt'])->name('modules.finance.debts.store');
            Route::post('debts/{debt}/pay', [FinanceCashflowController::class, 'payDebt'])->name('modules.finance.debts.pay');
        });

        Route::middleware('outlet.permission:finance.accounts.manage')->group(function () {
            Route::post('accounts', [FinanceCashflowController::class, 'storeAccount'])->name('modules.finance.accounts.store');
            Route::delete('accounts/{account}', [FinanceCashflowController::class, 'destroyAccount'])->name('modules.finance.accounts.destroy');
        });

        Route::get('profit-loss', [FinanceProfitLossController::class, 'index'])
            ->middleware('outlet.permission:finance.pnl.view')
            ->name('modules.finance.profit-loss');
    });

    // Fase 6 — Live Full Double-Entry Accounting Module
    Route::prefix('modules/accounting')->middleware('module:accounting')->group(function () {
        Route::middleware('outlet.permission:accounting.coa.manage')->group(function () {
            Route::get('coa', [AccountingCoaController::class, 'index'])->name('modules.accounting.coa');
            Route::post('coa', [AccountingCoaController::class, 'store'])->name('modules.accounting.coa.store');
            Route::delete('coa/{account}', [AccountingCoaController::class, 'destroy'])->name('modules.accounting.coa.destroy');
        });

        Route::middleware('outlet.permission:accounting.journals.manage')->group(function () {
            Route::get('journals', [AccountingJournalController::class, 'index'])->name('modules.accounting.journals');
            Route::post('journals', [AccountingJournalController::class, 'store'])->name('modules.accounting.journals.store');
            Route::post('journals/sync-pos', [AccountingJournalController::class, 'syncPos'])->name('modules.accounting.journals.sync-pos');
            Route::post('journals/{journal}/reverse', [AccountingJournalController::class, 'reverse'])->name('modules.accounting.journals.reverse');
        });

        Route::get('ledger', [AccountingLedgerController::class, 'index'])
            ->middleware('outlet.permission:accounting.statements.view')
            ->name('modules.accounting.ledger');
    });

    // Fase 7 — Live Promo & Loyalty Module
    Route::prefix('modules/promo')->middleware('module:promo')->group(function () {
        Route::middleware('outlet.permission:promo.campaigns.manage')->group(function () {
            Route::get('campaigns', [PromoCampaignController::class, 'index'])->name('modules.promo.campaigns');
            Route::post('campaigns', [PromoCampaignController::class, 'store'])->name('modules.promo.campaigns.store');
            Route::post('campaigns/{campaign}/toggle', [PromoCampaignController::class, 'toggle'])->name('modules.promo.campaigns.toggle');
            Route::delete('campaigns/{campaign}', [PromoCampaignController::class, 'destroy'])->name('modules.promo.campaigns.destroy');
        });

        Route::post('validate-voucher', [PromoCampaignController::class, 'validateVoucher'])
            ->middleware('outlet.permission:core.pos.access')
            ->name('modules.promo.validate-voucher');

        Route::middleware('outlet.permission:promo.loyalty.manage')->group(function () {
            Route::get('loyalty', [PromoLoyaltyController::class, 'index'])->name('modules.promo.loyalty');
            Route::post('loyalty/adjust', [PromoLoyaltyController::class, 'adjust'])->name('modules.promo.loyalty.adjust');
        });
    });

    // Fase 7 — Live Staff, Attendance & Payroll Module
    Route::prefix('modules/staff')->middleware('module:staff')->group(function () {
        Route::middleware('outlet.permission:staff.attendance.manage')->group(function () {
            Route::get('attendance', [StaffAttendanceController::class, 'index'])->name('modules.staff.attendance');
            Route::post('employees', [StaffAttendanceController::class, 'storeEmployee'])->name('modules.staff.employees.store');
            Route::delete('employees/{employee}', [StaffAttendanceController::class, 'destroyEmployee'])->name('modules.staff.employees.destroy');
            Route::post('attendance/check-in', [StaffAttendanceController::class, 'checkIn'])->name('modules.staff.attendance.check-in');
            Route::post('attendance/{attendance}/check-out', [StaffAttendanceController::class, 'checkOut'])->name('modules.staff.attendance.check-out');
        });

        Route::middleware('outlet.permission:staff.payroll.manage')->group(function () {
            Route::get('payroll', [StaffPayrollController::class, 'index'])->name('modules.staff.payroll');
            Route::post('advances', [StaffPayrollController::class, 'storeAdvance'])->name('modules.staff.advances.store');
            Route::post('advances/{advance}/settle', [StaffPayrollController::class, 'settleAdvance'])->name('modules.staff.advances.settle');
            Route::post('payrolls', [StaffPayrollController::class, 'storePayroll'])->name('modules.staff.payrolls.store');
            Route::post('payrolls/{payroll}/pay', [StaffPayrollController::class, 'payPayroll'])->name('modules.staff.payrolls.pay');
        });
    });
});

require __DIR__.'/settings.php';
