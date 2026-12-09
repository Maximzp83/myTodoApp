<?php

declare(strict_types=1);

use App\Models\Note;
use App\Models\NoteTab;
use App\Models\User;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

it('lists only the account\'s tabs, oldest first', function () {
    $older = NoteTab::factory()->for($this->user)->create(['name' => 'Ideas', 'created_at' => now()->subMinute()]);
    $newer = NoteTab::factory()->for($this->user)->create(['name' => 'Plans']);
    NoteTab::factory()->create(['name' => 'Someone else\'s']);

    $this->getJson('/api/note-tabs')
        ->assertOk()
        ->assertExactJson([
            ['id' => $older->id, 'name' => 'Ideas'],
            ['id' => $newer->id, 'name' => 'Plans'],
        ]);
});

it('creates and renames a tab with a trimmed name', function () {
    $id = $this->postJson('/api/note-tabs', ['name' => '  Ideas  '])
        ->assertCreated()
        ->assertJson(['name' => 'Ideas'])
        ->json('id');

    $this->patchJson("/api/note-tabs/{$id}", ['name' => 'Plans'])
        ->assertOk()
        ->assertExactJson(['id' => $id, 'name' => 'Plans']);
});

it('rejects an empty, too long, or already used name in any letter case', function (string $name, string $message) {
    NoteTab::factory()->for($this->user)->create(['name' => 'Ideas']);

    $this->postJson('/api/note-tabs', ['name' => $name])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['name' => $message]);
})->with([
    'empty' => ['   ', 'required'],
    'too long' => [str_repeat('a', 51), 'must not be greater than 50'],
    'used' => ['IDEAS', 'A tab with this name already exists.'],
]);

it('deletes a tab and moves its notes to General', function () {
    $tab = NoteTab::factory()->for($this->user)->create();
    $note = Note::factory()->for($this->user)->create(['tab_id' => $tab->id]);

    $this->deleteJson("/api/note-tabs/{$tab->id}")->assertNoContent();

    expect(NoteTab::query()->count())->toBe(0)
        ->and($note->fresh())
        ->tab_id->toBeNull()
        ->user_id->toBe($this->user->id);
});

it('answers 404 for another account\'s tab and leaves it unchanged', function (string $method, array $body) {
    $tab = NoteTab::factory()->create(['name' => 'Theirs']);

    $this->json($method, "/api/note-tabs/{$tab->id}", $body)->assertNotFound();

    expect($tab->fresh()?->name)->toBe('Theirs');
})->with([
    'rename' => ['PATCH', ['name' => 'Mine']],
    'delete' => ['DELETE', []],
]);
