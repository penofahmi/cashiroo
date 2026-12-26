<?php

use App\Core\Http\Controllers\AuditLogController;
use App\Core\Http\Controllers\BackupController;
use App\Core\Http\Controllers\CatalogController;
use App\Core\Http\Controllers\ContactController;
use App\Core\Http\Controllers\CopilotController;
use App\Core\Http\Controllers\DashboardController;
use App\Core\Http\Controllers\ModuleController;
use App\Core\Http\Controllers\ModulePlaceholderController;
use App\Core\Http\Controllers\NotificationController;
use App\Core\Http\Controllers\OutletController;
use App\Core\Http\Controllers\PosController;
use App\Core\Http\Controllers\PurchaseController;
use App\Core\Http\Controllers\ReportController;
use App\Core\Http\Controllers\RoleController;
use App\Core\Http\Controllers\ShiftController;
use App\Modules\Retail\Http\Controllers\KasbonController;
use App\Modules\Retail\Http\Controllers\RetailPricingController;
use App\Modules\Retail\Http\Controllers\StockOpnameController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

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

    // Notifications & AI Copilot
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

    // Modular Workspace Placeholders (Fase 3+)
    foreach (['fnb', 'workshop', 'finance', 'accounting', 'promo', 'staff', 'whatsapp'] as $moduleKey) {
        Route::get("modules/{$moduleKey}/{section}", ModulePlaceholderController::class)
            ->defaults('moduleKey', $moduleKey)
            ->middleware("module:{$moduleKey}")
            ->name("modules.{$moduleKey}.section");
    }
});

require __DIR__.'/settings.php';
