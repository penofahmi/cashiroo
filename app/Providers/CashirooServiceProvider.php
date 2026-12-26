<?php

namespace App\Providers;

use App\Core\Context\OutletContext;
use App\Core\Contracts\CashirooModuleInterface;
use App\Core\Contracts\WhatsAppDriverInterface;
use App\Core\Support\ModuleRegistry;
use App\Modules\WhatsApp\Drivers\LogWhatsAppDriver;
use Illuminate\Support\ServiceProvider;

class CashirooServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(ModuleRegistry::class, function (): ModuleRegistry {
            /** @var list<class-string<CashirooModuleInterface>> $modules */
            $modules = config('cashiroo.modules', []);

            return new ModuleRegistry($modules);
        });

        $this->app->scoped(OutletContext::class, fn (): OutletContext => new OutletContext);

        $this->app->bind(WhatsAppDriverInterface::class, function (): WhatsAppDriverInterface {
            return new LogWhatsAppDriver;
        });
    }

    public function boot(): void
    {
        //
    }
}
