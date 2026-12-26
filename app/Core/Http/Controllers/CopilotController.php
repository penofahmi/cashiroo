<?php

namespace App\Core\Http\Controllers;

use App\Core\Context\OutletContext;
use App\Core\Support\CopilotService;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CopilotController extends Controller
{
    public function ask(Request $request, OutletContext $outletContext, CopilotService $copilotService): JsonResponse
    {
        $validated = $request->validate([
            'prompt' => ['required', 'string', 'max:500'],
        ]);

        $user = $request->user();

        if (! $user) {
            abort(401);
        }

        $result = $copilotService->answer(
            prompt: $validated['prompt'],
            user: $user,
            outlet: $outletContext->current(),
        );

        return response()->json($result);
    }
}
