<?php

declare(strict_types=1);

use App\Models\Note;
use App\Models\User;
use Illuminate\Testing\TestResponse;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
    // a, b, c in this order.
    $this->notes = collect(['a', 'b', 'c'])->mapWithKeys(fn (string $name, int $index) => [
        $name => Note::factory()->for($this->user)->inOrder($index + 1)->create(['title' => $name]),
    ]);
});

/** The account's note titles in their order, as the app sorts them. */
function noteOrder(User $user): array
{
    return $user->notes()->orderBy('position')->orderByDesc('created_at')->orderByDesc('id')->pluck('title')->all();
}

function move(object $test, Note $note, ?Note $after): TestResponse
{
    return $test->postJson("/api/notes/{$note->id}/move", ['afterId' => $after?->id]);
}

it('places a note right after another and returns every note\'s new position', function () {
    $response = move($this, $this->notes['a'], $this->notes['b'])->assertOk();

    expect(noteOrder($this->user))->toBe(['b', 'a', 'c'])
        ->and(collect($response->json())->pluck('position', 'id')->all())->toEqual([
            $this->notes['a']->id => 2,
            $this->notes['b']->id => 1,
            $this->notes['c']->id => 3,
        ]);
});

it('places a note first when it goes after nothing', function () {
    move($this, $this->notes['c'], null)->assertOk();

    expect(noteOrder($this->user))->toBe(['c', 'a', 'b']);
});

it('renumbers from the current order, including a new note at the top', function () {
    Note::factory()->for($this->user)->create(['title' => 'new']);

    move($this, $this->notes['a'], $this->notes['c'])->assertOk();

    expect(noteOrder($this->user))->toBe(['new', 'b', 'c', 'a'])
        ->and($this->user->notes()->pluck('position')->sort()->values()->all())->toBe([1, 2, 3, 4]);
});

it('does not place a note after itself or after another account\'s note', function (Closure $after) {
    move($this, $this->notes['a'], $after())
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['afterId' => 'Your notes changed. Refresh and try again.']);

    expect(noteOrder($this->user))->toBe(['a', 'b', 'c']);
})->with([
    'itself' => [fn () => test()->notes['a']],
    'another account\'s note' => [fn () => Note::factory()->create()],
]);

it('leaves the other account\'s notes alone', function () {
    $theirs = Note::factory()->inOrder(7)->create();

    move($this, $this->notes['c'], null)->assertOk();

    expect($theirs->fresh()?->position)->toBe(7);
});

it('rejects an afterId that is missing or not a UUID', function (array $body) {
    $this->postJson("/api/notes/{$this->notes['a']->id}/move", $body)
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['afterId']);
})->with([
    'missing' => [[]],
    'not a UUID' => [['afterId' => 'b']],
]);
