<?php

use App\Modules\Accounting\AccountingModule;
use App\Modules\AuditLog\AuditLogModule;
use App\Modules\Finance\FinanceModule;
use App\Modules\Fnb\FnbModule;
use App\Modules\Promo\PromoModule;
use App\Modules\Retail\RetailModule;
use App\Modules\Staff\StaffModule;
use App\Modules\WhatsApp\WhatsAppModule;
use App\Modules\Workshop\WorkshopModule;

return [
    /*
    |--------------------------------------------------------------------------
    | Registered Business & Operational Modules
    |--------------------------------------------------------------------------
    | Tambahkan class modul baru di sini untuk otomatis muncul di Outlet
    | Module Manager, RBAC Modular, dan Sidebar Dinamis.
    */
    'modules' => [
        // Bidang Usaha (Vertical)
        RetailModule::class,
        FnbModule::class,
        WorkshopModule::class,

        // Operasional, Keuangan & Keamanan
        FinanceModule::class,
        AccountingModule::class,
        PromoModule::class,
        StaffModule::class,
        AuditLogModule::class,

        // Integrasi
        WhatsAppModule::class,
    ],

    /*
    |--------------------------------------------------------------------------
    | Preset Business Types (Extensible)
    |--------------------------------------------------------------------------
    */
    'business_types' => [
        'retail' => [
            'label' => 'Kelontong / Retail',
            'description' => 'Toko sembako, minimarket, grosir, dan eceran.',
        ],
        'fnb' => [
            'label' => 'F&B / Kuliner',
            'description' => 'Warung makan, kafe, minuman, dan restoran.',
        ],
        'workshop' => [
            'label' => 'Bengkel / Servis',
            'description' => 'Bengkel motor/mobil, jasa perbaikan, dan sparepart.',
        ],
        'hybrid' => [
            'label' => 'Multi-Bidang / Custom',
            'description' => 'Gabungan beberapa modul sekaligus atau bidang usaha baru.',
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | WhatsApp Gateway Configuration
    |--------------------------------------------------------------------------
    */
    'whatsapp' => [
        'default_driver' => env('WHATSAPP_DRIVER', 'log'),
        'drivers' => [
            'log' => [
                'label' => 'Log / Simulasi Lokal',
            ],
            'webhook' => [
                'label' => 'Local Baileys / HTTP Gateway',
                'base_url' => env('WHATSAPP_GATEWAY_URL', 'http://127.0.0.1:3001'),
                'api_key' => env('WHATSAPP_GATEWAY_API_KEY'),
            ],
        ],
    ],
];
