<?php

namespace App\Core\Support;

use App\Core\Models\AuditLog;
use App\Core\Models\Outlet;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

class AuditLogger
{
    /**
     * @param  array<string, mixed>  $properties
     */
    public static function record(
        string $action,
        string $description,
        ?Outlet $outlet = null,
        ?User $user = null,
        string $moduleKey = 'core',
        ?Model $subject = null,
        array $properties = [],
    ): AuditLog {
        return AuditLog::query()->create([
            'outlet_id' => $outlet?->id,
            'user_id' => $user?->id ?? auth()->id(),
            'module_key' => $moduleKey,
            'action' => $action,
            'description' => $description,
            'subject_type' => $subject ? $subject::class : null,
            'subject_id' => $subject?->getKey(),
            'properties' => $properties === [] ? null : $properties,
            'ip_address' => request()?->ip(),
        ]);
    }
}
