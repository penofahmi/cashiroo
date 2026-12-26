<?php

namespace App\Core\Context;

use App\Core\Models\Outlet;
use App\Models\User;
use Illuminate\Support\Collection;

class OutletContext
{
    protected ?Outlet $currentOutlet = null;

    /** @var Collection<int, Outlet>|null */
    protected ?Collection $availableOutlets = null;

    public function resolveForUser(?User $user): ?Outlet
    {
        if (! $user) {
            $this->currentOutlet = null;
            $this->availableOutlets = collect();

            return null;
        }

        $outlets = $this->availableOutletsFor($user);
        $this->availableOutlets = $outlets;

        if ($outlets->isEmpty()) {
            $this->currentOutlet = null;

            return null;
        }

        $selected = $user->current_outlet_id
            ? $outlets->firstWhere('id', $user->current_outlet_id)
            : null;

        if (! $selected) {
            $selected = $outlets->firstWhere('pivot.is_default', true) ?? $outlets->first();

            if ($selected && $user->current_outlet_id !== $selected->id) {
                $user->forceFill(['current_outlet_id' => $selected->id])->saveQuietly();
            }
        }

        $this->currentOutlet = $selected;

        return $this->currentOutlet;
    }

    public function current(): ?Outlet
    {
        return $this->currentOutlet;
    }

    /**
     * @return Collection<int, Outlet>
     */
    public function available(): Collection
    {
        return $this->availableOutlets ?? collect();
    }

    public function setCurrent(?Outlet $outlet): void
    {
        $this->currentOutlet = $outlet;
    }

    /**
     * @return Collection<int, Outlet>
     */
    public function availableOutletsFor(User $user): Collection
    {
        if ($user->is_super_admin) {
            return Outlet::query()
                ->with('modules')
                ->where('is_active', true)
                ->orderBy('name')
                ->get();
        }

        return $user->outlets()
            ->with('modules')
            ->where('outlets.is_active', true)
            ->orderBy('outlets.name')
            ->get();
    }
}
