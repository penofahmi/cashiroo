<?php

use App\Core\Http\Controllers\CopilotController;
use App\Core\Http\Controllers\DashboardController;
use App\Core\Http\Controllers\ModuleController;
use App\Core\Http\Controllers\ModulePlaceholderController;
use App\Core\Http\Controllers\NotificationController;
use App\Core\Http\Controllers\OutletController;
use App\Core\Http\Controllers\RoleController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::post('outlets/switch', [OutletController::class, 'switch'])->name('outlets.switch');

    Route::get('outlets', [OutletController::class, 'index'])->name('outlets.index');
    Route::post('outlets', [OutletController::class, 'store'])->name('outlets.store');
    Route::put('outlets/{outlet}', [OutletController::class, 'update'])
        ->middleware('outlet.permission:core.outlets.manage')
        ->name('outlets.update');

    Route::middleware('outlet.permission:core.modules.manage')->group(function () {
        Route::get('modules', [ModuleController::class, 'index'])->name('modules.index');
        Route::post('modules/{moduleKey}/toggle', [ModuleController::class, 'toggle'])->name('modules.toggle');
    });

    Route::middleware('outlet.permission:core.roles.manage')->group(function () {
        Route::get('roles', [RoleController::class, 'index'])->name('roles.index');
        Route::post('roles', [RoleController::class, 'store'])->name('roles.store');
        Route::put('roles/{role}', [RoleController::class, 'update'])->name('roles.update');
        Route::delete('roles/{role}', [RoleController::class, 'destroy'])->name('roles.destroy');
        Route::post('roles/assign-member', [RoleController::class, 'assignMember'])->name('roles.assign-member');
    });

    Route::post('notifications/read-all', [NotificationController::class, 'markAllAsRead'])
        ->name('notifications.read-all');
    Route::post('notifications/{notification}/read', [NotificationController::class, 'markAsRead'])
        ->name('notifications.read');

    Route::post('copilot/ask', [CopilotController::class, 'ask'])->name('copilot.ask');

    foreach (['retail', 'fnb', 'workshop', 'whatsapp'] as $moduleKey) {
        Route::get("modules/{$moduleKey}/{section}", ModulePlaceholderController::class)
            ->defaults('moduleKey', $moduleKey)
            ->middleware("module:{$moduleKey}")
            ->name("modules.{$moduleKey}.section");
    }
});

require __DIR__.'/settings.php';
