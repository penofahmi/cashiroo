<?php

namespace Tests\Feature;

use App\Core\Models\Customer;
use App\Core\Models\Item;
use App\Models\User;
use Database\Seeders\CashirooSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GlobalSearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_global_search_returns_matching_items_and_customers(): void
    {
        $this->seed(CashirooSetupSeeder::class);
        $owner = User::query()->where('email', 'owner@cashiroo.local')->firstOrFail();
        $item = Item::query()->firstOrFail();
        $customer = Customer::query()->firstOrFail();

        // Too short returns empty
        $this->actingAs($owner)
            ->getJson('/search?q=a')
            ->assertOk()
            ->assertExactJson(['results' => []]);

        // Search by item SKU
        $itemRes = $this->actingAs($owner)
            ->getJson('/search?q='.urlencode($item->sku))
            ->assertOk();

        $this->assertTrue(
            collect($itemRes->json('results'))->contains(fn ($row): bool => $row['title'] === $item->name),
        );

        // Search by customer name
        $custRes = $this->actingAs($owner)
            ->getJson('/search?q='.urlencode(substr($customer->name, 0, 5)))
            ->assertOk();

        $this->assertTrue(
            collect($custRes->json('results'))->contains(fn ($row): bool => $row['title'] === $customer->name),
        );

        // Enable workshop & whatsapp modules and verify global search runs cleanly across all modules
        $this->actingAs($owner)->post('/modules/workshop/toggle', ['is_enabled' => true])->assertRedirect();
        $this->actingAs($owner)->post('/modules/whatsapp/toggle', ['is_enabled' => true])->assertRedirect();

        $this->actingAs($owner)
            ->getJson('/search?q=SPK')
            ->assertOk()
            ->assertJsonStructure(['results']);
    }
}
