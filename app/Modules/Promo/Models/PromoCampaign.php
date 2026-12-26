<?php

namespace App\Modules\Promo\Models;

use App\Core\Models\Outlet;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PromoCampaign extends Model
{
    protected $fillable = [
        'outlet_id',
        'code',
        'name',
        'campaign_type',
        'discount_type',
        'discount_value',
        'min_purchase',
        'max_discount',
        'usage_limit',
        'usage_count',
        'starts_at',
        'ends_at',
        'bundle_items',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'discount_value' => 'float',
            'min_purchase' => 'float',
            'max_discount' => 'float',
            'starts_at' => 'date',
            'ends_at' => 'date',
            'bundle_items' => 'array',
            'is_active' => 'boolean',
        ];
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function calculateDiscount(float $subtotal): float
    {
        if (! $this->is_active || $subtotal < $this->min_purchase) {
            return 0.0;
        }

        $today = now()->toDateString();

        if ($this->starts_at && $today < $this->starts_at->toDateString()) {
            return 0.0;
        }

        if ($this->ends_at && $today > $this->ends_at->toDateString()) {
            return 0.0;
        }

        if ($this->usage_limit !== null && $this->usage_count >= $this->usage_limit) {
            return 0.0;
        }

        $raw = $this->discount_type === 'percent'
            ? round($subtotal * ($this->discount_value / 100), 2)
            : round($this->discount_value, 2);

        if ($this->max_discount !== null && $this->max_discount > 0) {
            $raw = min($raw, $this->max_discount);
        }

        return min($subtotal, max(0.0, $raw));
    }
}
