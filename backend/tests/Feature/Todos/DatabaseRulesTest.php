<?php

declare(strict_types=1);

use App\Models\Category;
use App\Models\Todo;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

// The database keeps these rules even for code that skips validation, as the
// Supabase schema did (supabase/tests/ownership.sql).

it('does not store a task in another account\'s category', function () {
    $theirs = Category::factory()->create();

    expect(fn () => Todo::factory()->create(['category_id' => $theirs->id]))
        ->toThrow(QueryException::class, 'todos_category_owner');
});

it('rejects values outside the limits', function (Closure $write, string $constraint) {
    expect($write)->toThrow(QueryException::class, $constraint);
})->with([
    'untrimmed title' => [fn () => Todo::factory()->create(['title' => ' Padded']), 'todos_title_check'],
    'priority 5' => [fn () => Todo::factory()->create(['priority_id' => 5]), 'todos_priority_check'],
    'empty note' => [fn () => Todo::factory()->create(['note' => '']), 'todos_note_check'],
    'category name over 50' => [fn () => Category::factory()->create(['name' => str_repeat('a', 51)]), 'categories_name_check'],
]);

it('keeps category names unique per account in any letter case', function () {
    $user = User::factory()->create();
    Category::factory()->for($user)->create(['name' => 'Work']);

    expect(fn () => Category::factory()->for($user)->create(['name' => 'WORK']))
        ->toThrow(QueryException::class, 'categories_owner_name');
});

it('removes an account\'s categories and tasks with the account', function () {
    $user = User::factory()->create();
    $category = Category::factory()->for($user)->create();
    Todo::factory()->for($user)->create(['category_id' => $category->id]);

    $user->delete();

    expect(DB::table('categories')->count())->toBe(0)
        ->and(DB::table('todos')->count())->toBe(0);
});
