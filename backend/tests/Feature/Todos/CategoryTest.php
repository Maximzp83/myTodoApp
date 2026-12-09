<?php

declare(strict_types=1);

use App\Models\Category;
use App\Models\Todo;
use App\Models\User;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

it('lists only the account\'s categories, oldest first', function () {
    $older = Category::factory()->for($this->user)->create(['name' => 'Work', 'created_at' => now()->subMinute()]);
    $newer = Category::factory()->for($this->user)->create(['name' => 'Home']);
    Category::factory()->create(['name' => 'Someone else\'s']);

    $this->getJson('/api/categories')
        ->assertOk()
        ->assertExactJson([
            ['id' => $older->id, 'name' => 'Work'],
            ['id' => $newer->id, 'name' => 'Home'],
        ]);
});

it('creates a category with a trimmed name', function () {
    $response = $this->postJson('/api/categories', ['name' => '  Work  '])
        ->assertCreated()
        ->assertJson(['name' => 'Work']);

    expect(Category::query()->sole())
        ->id->toBe($response->json('id'))
        ->user_id->toBe($this->user->id);
});

it('rejects an empty, too long, or already used name in any letter case', function (string $name, string $message) {
    Category::factory()->for($this->user)->create(['name' => 'Work']);

    $this->postJson('/api/categories', ['name' => $name])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['name' => $message]);
})->with([
    'empty' => ['   ', 'required'],
    'too long' => [str_repeat('a', 51), 'must not be greater than 50'],
    'used' => ['wORK', 'A category with this name already exists.'],
]);

it('allows a name that another account already uses', function () {
    Category::factory()->create(['name' => 'Work']);

    $this->postJson('/api/categories', ['name' => 'Work'])->assertCreated();
});

it('renames a category, also to another letter case of its own name', function () {
    $category = Category::factory()->for($this->user)->create(['name' => 'Work']);

    $this->patchJson("/api/categories/{$category->id}", ['name' => 'WORK'])
        ->assertOk()
        ->assertExactJson(['id' => $category->id, 'name' => 'WORK']);
    expect($category->fresh()?->name)->toBe('WORK');
});

it('does not rename to the name of another category', function () {
    Category::factory()->for($this->user)->create(['name' => 'Home']);
    $category = Category::factory()->for($this->user)->create(['name' => 'Work']);

    $this->patchJson("/api/categories/{$category->id}", ['name' => 'home'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['name' => 'already exists']);
});

it('deletes a category and keeps its tasks without a category', function () {
    $category = Category::factory()->for($this->user)->create();
    $todo = Todo::factory()->for($this->user)->create(['category_id' => $category->id]);

    $this->deleteJson("/api/categories/{$category->id}")->assertNoContent();

    expect(Category::query()->count())->toBe(0)
        ->and($todo->fresh())
        ->category_id->toBeNull()
        ->user_id->toBe($this->user->id);
});

it('answers 404 for another account\'s category and leaves it unchanged', function (string $method, array $body) {
    $category = Category::factory()->create(['name' => 'Theirs']);

    $this->json($method, "/api/categories/{$category->id}", $body)->assertNotFound();

    expect($category->fresh()?->name)->toBe('Theirs');
})->with([
    'rename' => ['PATCH', ['name' => 'Mine']],
    'delete' => ['DELETE', []],
]);

it('answers 404 for an id that is not a UUID', function () {
    $this->patchJson('/api/categories/not-a-uuid', ['name' => 'Work'])->assertNotFound();
});
