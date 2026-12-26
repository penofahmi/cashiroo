<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Models\OutletNotification;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function markAsRead(Request $request, OutletNotification $notification, OutletContext $outletContext): RedirectResponse
    {
        $user = $request->user();
        $outlet = $outletContext->current();

        $isVisible = OutletNotification::query()
            ->visibleFor($user, $outlet)
            ->whereKey($notification->id)
            ->exists();

        if (! $isVisible) {
            abort(403, 'Notifikasi tidak dapat diakses.');
        }

        if ($notification->read_at === null) {
            $notification->forceFill(['read_at' => now()])->save();
        }

        return back();
    }

    public function markAllAsRead(Request $request, OutletContext $outletContext): RedirectResponse
    {
        $user = $request->user();
        $outlet = $outletContext->current();

        OutletNotification::query()
            ->visibleFor($user, $outlet)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return back()->with('success', 'Semua notifikasi ditandai sudah dibaca.');
    }
}
