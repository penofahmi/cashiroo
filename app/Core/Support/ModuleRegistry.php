<?php

namespace App\Core\Support;

use App\Core\Contracts\CashirooModuleInterface;
use App\Core\Models\Outlet;
use App\Models\User;
use InvalidArgumentException;

class ModuleRegistry
{
    /** @var array<string, CashirooModuleInterface> */
    protected array $modules = [];

    /**
     * @param  list<class-string<CashirooModuleInterface>>  $moduleClasses
     */
    public function __construct(array $moduleClasses = [])
    {
        foreach ($moduleClasses as $moduleClass) {
            $instance = app($moduleClass);

            if (! $instance instanceof CashirooModuleInterface) {
                throw new InvalidArgumentException("{$moduleClass} must implement ".CashirooModuleInterface::class);
            }

            $this->register($instance);
        }
    }

    public function register(CashirooModuleInterface $module): void
    {
        $this->modules[$module->key()] = $module;
    }

    /**
     * @return array<string, CashirooModuleInterface>
     */
    public function all(): array
    {
        return $this->modules;
    }

    public function get(string $key): ?CashirooModuleInterface
    {
        return $this->modules[$key] ?? null;
    }

    public function has(string $key): bool
    {
        return array_key_exists($key, $this->modules);
    }

    /**
     * @return list<string>
     */
    public function keys(): array
    {
        return array_keys($this->modules);
    }

    /**
     * Default module keys recommended for a given business type.
     *
     * @return list<string>
     */
    public function recommendedForBusinessType(string $businessType): array
    {
        $recommended = [];

        foreach ($this->modules as $module) {
            if (in_array($businessType, $module->businessTypes(), true)) {
                $recommended[] = $module->key();
            }
        }

        return $recommended;
    }

    /**
     * Return all module definitions serialized with enabled state for a given outlet.
     *
     * @return list<array<string, mixed>>
     */
    public function forOutlet(?Outlet $outlet): array
    {
        $outletModules = $outlet
            ? $outlet->modules->keyBy('module_key')
            : collect();

        $result = [];

        foreach ($this->modules as $module) {
            $record = $outletModules->get($module->key());

            $result[] = [
                'key' => $module->key(),
                'name' => $module->name(),
                'description' => $module->description(),
                'category' => $module->category(),
                'icon' => $module->icon(),
                'business_types' => $module->businessTypes(),
                'dependencies' => $module->dependencies(),
                'permissions' => $module->permissions(),
                'navigation' => $module->navigation(),
                'pos_slots' => $module->posSlots(),
                'is_enabled' => $record ? (bool) $record->is_enabled : false,
                'config' => array_merge($module->defaultConfig(), $record?->config ?? []),
            ];
        }

        return $result;
    }

    /**
     * Return permission groups available for an outlet (Core + only enabled modules, or all if $onlyEnabled is false).
     *
     * @return list<array{group: string, module_key: string|null, label: string, permissions: list<array{key: string, label: string, description: string}>}>
     */
    public function permissionGroupsForOutlet(?Outlet $outlet, bool $onlyEnabled = true): array
    {
        $groups = [
            [
                'group' => 'core',
                'module_key' => null,
                'label' => 'Core Cashiroo',
                'permissions' => CorePermissions::all(),
            ],
        ];

        $enabledKeys = $outlet ? $outlet->enabledModuleKeys() : [];

        foreach ($this->modules as $module) {
            if ($onlyEnabled && ! in_array($module->key(), $enabledKeys, true)) {
                continue;
            }

            $permissions = $module->permissions();

            if ($permissions === []) {
                continue;
            }

            $groups[] = [
                'group' => $module->key(),
                'module_key' => $module->key(),
                'label' => $module->name(),
                'permissions' => $permissions,
            ];
        }

        return $groups;
    }

    /**
     * All valid permission keys across Core and registered modules.
     *
     * @return list<string>
     */
    public function allValidPermissionKeys(): array
    {
        $keys = array_merge(['*'], CorePermissions::keys());

        foreach ($this->modules as $module) {
            foreach ($module->permissions() as $permission) {
                $keys[] = $permission['key'];
            }
        }

        return array_values(array_unique($keys));
    }

    /**
     * Dynamic module sidebar navigation filtered by outlet active modules and user permissions.
     *
     * @return list<array{module_key: string, module_name: string, items: list<array<string, mixed>>}>
     */
    public function navigationForUser(?User $user, ?Outlet $outlet): array
    {
        if (! $user || ! $outlet) {
            return [];
        }

        $enabledKeys = $outlet->enabledModuleKeys();
        $groups = [];

        foreach ($this->modules as $module) {
            if (! in_array($module->key(), $enabledKeys, true)) {
                continue;
            }

            $visibleItems = [];

            foreach ($module->navigation() as $item) {
                $requiredPermission = $item['permission'] ?? null;

                if ($requiredPermission && ! $user->hasOutletPermission($outlet, $requiredPermission)) {
                    continue;
                }

                $visibleItems[] = $item;
            }

            if ($visibleItems !== []) {
                $groups[] = [
                    'module_key' => $module->key(),
                    'module_name' => $module->name(),
                    'items' => $visibleItems,
                ];
            }
        }

        return $groups;
    }
}
