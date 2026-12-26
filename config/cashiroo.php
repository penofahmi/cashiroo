<?php

use App\Modules\Fnb\FnbModule;
use App\Modules\Retail\RetailModule;
use App\Modules\WhatsApp\WhatsAppModule;
use App\Modules\Workshop\WorkshopModule;

return [
    /*
    |--------------------------------------------------------------------------
    | Registered Business & Integration Modules
    |--------------------------------------------------------------------------
    | Tambahkan class modul baru di sini (misal LaundryModule, SalonModule)
    | untuk otomatis muncul di Outlet Module Manager, RBAC, dan Sidebar.
    */
    'modules' => [
        RetailModule::class,
        FnbModule::class,
        WorkshopModule::class,
        WhatsAppModule::class,
    ],

    /*
    |--------------------------------------------------------------------------
    | Preset Business Types (Extensible)
    |--------------------------------------------------------------------------
    | Outlet dapat memilih salah satu tipe di bawah atau tipe custom lain.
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
