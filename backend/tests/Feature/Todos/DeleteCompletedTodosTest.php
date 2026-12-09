<?php

declare(strict_types=1);

use App\Models\Category;
use App\Models\Todo;
use App\Models\User;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
    $this->work = Category::factory()->for($this->user)->create();
    $this->done = [
        'work' => Todo::factory()->for($this->user)->completed()->create(['category_id' => $this->work->id]),
        'none' => Todo::factory()->for($this->user)->completed()->create(),
    ];
    $this->open = Todo::factory()->for($this->user)->create(['category_id' => $this->work->id]);
    $this->theirs = Todo::factory()->completed()->create();
});

it('deletes completed tasks of the selected category and returns their ids', function (string $query, array $deleted) {
    $ids = array_map(fn (string $key) => $this->done[$key]->id, $deleted);
    $query = str_replace('{work}', $this->work->id, $query);

    $response = $this->deleteJson('/api/todos/completed'.$query)->assertOk();

    expect($response->json('deletedIds'))->toEqualCanonicalizing($ids)
        ->and(Todo::query()->whereKey($ids)->count())->toBe(0)
        ->and($this->open->fresh())->not->toBeNull()
        ->and($this->theirs->fresh())->not->toBeNull();
})->with([
    'every category' => ['', ['work', 'none']],
    'one category' => ['?category={work}', ['work']],
    'no category' => ['?category=none', ['none']],
]);

it('deletes nothing for another account\'s category', function () {
    $theirCategory = Category::factory()->create();
    Todo::factory()->for($theirCategory->user)->completed()->create(['category_id' => $theirCategory->id]);

    $this->deleteJson("/api/todos/completed?category={$theirCategory->id}")
        ->assertOk()
        ->assertExactJson(['deletedIds' => []]);
    expect(Todo::query()->count())->toBe(5);
});

it('rejects a category filter that is neither "none" nor an id', function () {
    $this->deleteJson('/api/todos/completed?category=work')
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['category']);
    expect(Todo::query()->count())->toBe(4);
});
