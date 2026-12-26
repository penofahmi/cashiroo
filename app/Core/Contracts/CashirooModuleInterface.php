<?php

namespace App\Core\Contracts;

interface CashirooModuleInterface
{
    /**
     * Unique module identifier (e.g. 'retail', 'fnb', 'workshop', 'whatsapp').
     */
    public function key(): string;

    /**
     * Human-readable display name.
     */
    public function name(): string;

    /**
     * Concise explanation of what the module adds.
     */
    public function description(): string;

    /**
     * Module category: 'vertical' (business domain) or 'integration' (add-on service).
     */
    public function category(): string;

    /**
     * Lucide icon name rendered on the frontend.
     */
    public function icon(): string;

    /**
     * Recommended business types that auto-suggest this module.
     *
     * @return list<string>
     */
    public function businessTypes(): array;

    /**
     * Keys of other modules required before enabling this module.
     *
     * @return list<string>
     */
    public function dependencies(): array;

    /**
     * Permissions exposed by this module.
     *
     * @return list<array{key: string, label: string, description: string}>
     */
    public function permissions(): array;

    /**
     * Sidebar navigation items registered when this module is enabled.
     *
     * @return list<array{title: string, href: string, icon: string, permission: string, badge?: string}>
     */
    public function navigation(): array;

    /**
     * Capability slots injected into the POS checkout screen.
     *
     * @return list<array{slot: string, label: string, description: string}>
     */
    public function posSlots(): array;

    /**
     * Default per-outlet configuration stored in outlet_modules.config.
     *
     * @return array<string, mixed>
     */
    public function defaultConfig(): array;
}
