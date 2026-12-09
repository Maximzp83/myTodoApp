<?php

declare(strict_types=1);

use App\Models\Category;
use App\Models\Todo;
use App\Models\User;
use Carbon\CarbonImmutable;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

it('lists only the account\'s tasks in the order they were created', function () {
    $first = Todo::factory()->for($this->user)->create(['title' => 'First']);
    $second = Todo::factory()->for($this->user)->create(['title' => 'Second']);
    Todo::factory()->create(['title' => 'Someone else\'s']);

    $this->getJson('/api/todos')
        ->assertOk()
        ->assertJsonCount(2)
        ->assertJsonPath('0.id', $first->id)
        ->assertJsonPath('1.id', $second->id);
});

it('creates a task in the shape of the app\'s Todo type', function () {
    $category = Category::factory()->for($this->user)->create();

    $response = $this->postJson('/api/todos', [
        'title' => '  Buy milk  ',
        'priorityId' => 3,
        'categoryId' => $category->id,
    ])->assertCreated();

    $todo = Todo::query()->sole();
    $response->assertExactJson([
        'id' => $todo->id,
        'title' => 'Buy milk',
        'completed' => false,
        'createdAt' => $todo->created_at?->toISOString(),
        'priorityId' => 3,
        'categoryId' => $category->id,
        'note' => null,
    ]);
    expect($todo->user_id)->toBe($this->user->id);
});

it('keeps microseconds in the creation time, so tasks keep their order', function () {
    $this->travelTo(CarbonImmutable::parse('2026-12-09 10:00:00.123456 UTC'));

    $this->postJson('/api/todos', ['title' => 'Timed'])
        ->assertCreated()
        ->assertJson(['createdAt' => '2026-12-09T10:00:00.123456Z', 'priorityId' => 2, 'categoryId' => null]);

    // Read back from the database.
    expect(Todo::query()->sole()->created_at?->toISOString())->toBe('2026-12-09T10:00:00.123456Z');
});

it('rejects an invalid task', function (array $body, string $field) {
    $this->postJson('/api/todos', $body)
        ->assertUnprocessable()
        ->assertJsonValidationErrors([$field]);
    expect(Todo::query()->count())->toBe(0);
})->with([
    'empty title' => [['title' => '   '], 'title'],
    'title over 120 characters' => [['title' => str_repeat('a', 121)], 'title'],
    'priority below 1' => [['title' => 'A', 'priorityId' => 0], 'priorityId'],
    'priority above 4' => [['title' => 'A', 'priorityId' => 5], 'priorityId'],
    'category that is not a UUID' => [['title' => 'A', 'categoryId' => 'work'], 'categoryId'],
]);

it('does not put a task into another account\'s category', function () {
    $theirs = Category::factory()->create();

    $this->postJson('/api/todos', ['title' => 'A', 'categoryId' => $theirs->id])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['categoryId' => 'Choose one of your categories.']);
});

it('completes, moves, and annotates a task, changing only what is sent', function () {
    $category = Category::factory()->for($this->user)->create();
    $todo = Todo::factory()->for($this->user)->create(['title' => 'Task', 'priority_id' => 4]);

    $this->patchJson("/api/todos/{$todo->id}", ['completed' => true])
        ->assertOk()
        ->assertJson(['completed' => true, 'categoryId' => null, 'priorityId' => 4]);
    $this->patchJson("/api/todos/{$todo->id}", ['categoryId' => $category->id])
        ->assertOk()
        ->assertJson(['completed' => true, 'categoryId' => $category->id]);
    $this->patchJson("/api/todos/{$todo->id}", ['note' => "  Indented\n\nlines  "])
        ->assertOk()
        ->assertJson(['note' => "  Indented\n\nlines  ", 'categoryId' => $category->id]);
    $this->patchJson("/api/todos/{$todo->id}", ['note' => null, 'categoryId' => null])
        ->assertOk()
        ->assertJson(['note' => null, 'categoryId' => null, 'completed' => true, 'title' => 'Task']);
});

it('rejects a note over 2000 characters and another account\'s category', function (array $body, string $field) {
    $todo = Todo::factory()->for($this->user)->create();

    $this->patchJson("/api/todos/{$todo->id}", $body)
        ->assertUnprocessable()
        ->assertJsonValidationErrors([$field]);
    expect($todo->fresh())->note->toBeNull()->category_id->toBeNull();
})->with([
    'long note' => [['note' => str_repeat('a', 2001)], 'note'],
    'their category' => [fn () => ['categoryId' => Category::factory()->create()->id], 'categoryId'],
]);

it('deletes a task', function () {
    $todo = Todo::factory()->for($this->user)->create();

    $this->deleteJson("/api/todos/{$todo->id}")->assertNoContent();

    expect(Todo::query()->count())->toBe(0);
});

it('answers 404 for another account\'s task and leaves it unchanged', function (string $method, array $body) {
    $todo = Todo::factory()->create(['title' => 'Theirs']);

    $this->json($method, "/api/todos/{$todo->id}", $body)->assertNotFound();

    expect($todo->fresh())->title->toBe('Theirs')->completed->toBeFalse();
})->with([
    'complete' => ['PATCH', ['completed' => true]],
    'delete' => ['DELETE', []],
]);

it('asks to sign in for every endpoint', function (string $method, string $uri) {
    auth()->logout();

    $this->json($method, $uri)->assertUnauthorized();
})->with([
    ['GET', '/api/todos'],
    ['POST', '/api/todos'],
    ['PATCH', '/api/todos/00000000-0000-4000-8000-000000000001'],
    ['DELETE', '/api/todos/00000000-0000-4000-8000-000000000001'],
    ['DELETE', '/api/todos/completed'],
    ['GET', '/api/categories'],
    ['POST', '/api/categories'],
    ['PATCH', '/api/categories/00000000-0000-4000-8000-000000000001'],
    ['DELETE', '/api/categories/00000000-0000-4000-8000-000000000001'],
]);
