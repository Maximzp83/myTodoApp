<?php

declare(strict_types=1);

use App\Models\Note;
use App\Models\NoteTab;
use App\Models\User;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

it('lists only the account\'s notes in the shape of the app\'s Note type', function () {
    $note = Note::factory()->for($this->user)->create(['title' => 'Mine', 'content' => "Line\n"]);
    Note::factory()->create(['title' => 'Someone else\'s']);

    $this->getJson('/api/notes')
        ->assertOk()
        ->assertExactJson([[
            'id' => $note->id,
            'tabId' => null,
            'title' => 'Mine',
            'content' => "Line\n",
            'createdAt' => $note->created_at->toIso8601ZuluString('microsecond'),
            'position' => $note->fresh()?->position,
        ]]);
});

it('creates an empty note in General before all existing notes', function () {
    $existing = Note::factory()->for($this->user)->inOrder(1)->create();

    $response = $this->postJson('/api/notes', ['tabId' => null, 'title' => '', 'content' => ''])
        ->assertCreated()
        ->assertJson(['tabId' => null, 'title' => '', 'content' => '']);

    expect($response->json('position'))->toBeInt()->toBeLessThan($existing->position);
});

it('saves the title trimmed and the content exactly as typed', function () {
    $tab = NoteTab::factory()->for($this->user)->create();

    $this->postJson('/api/notes', ['tabId' => $tab->id, 'title' => '  Plan  ', 'content' => "  Hike\n\nCinema  "])
        ->assertCreated()
        ->assertJson(['tabId' => $tab->id, 'title' => 'Plan', 'content' => "  Hike\n\nCinema  "]);
});

it('replaces the tab, title, and content of a note and keeps its position', function () {
    $tab = NoteTab::factory()->for($this->user)->create();
    $note = Note::factory()->for($this->user)->inOrder(3)->create(['title' => 'Old']);

    $this->patchJson("/api/notes/{$note->id}", ['tabId' => $tab->id, 'title' => 'New', 'content' => 'Body'])
        ->assertOk()
        ->assertJson(['tabId' => $tab->id, 'title' => 'New', 'content' => 'Body', 'position' => 3]);
    $this->patchJson("/api/notes/{$note->id}", ['tabId' => null, 'title' => 'New', 'content' => ''])
        ->assertOk()
        ->assertJson(['tabId' => null, 'content' => '']);
});

it('rejects an invalid note', function (Closure $body, string $field) {
    $this->postJson('/api/notes', $body())
        ->assertUnprocessable()
        ->assertJsonValidationErrors([$field]);
    expect(Note::query()->count())->toBe(0);
})->with([
    'missing tab' => [fn () => ['title' => '', 'content' => ''], 'tabId'],
    'title over 120' => [fn () => ['tabId' => null, 'title' => str_repeat('a', 121), 'content' => ''], 'title'],
    'content over 10000' => [fn () => ['tabId' => null, 'title' => '', 'content' => str_repeat('a', 10001)], 'content'],
    'another account\'s tab' => [fn () => ['tabId' => NoteTab::factory()->create()->id, 'title' => '', 'content' => ''], 'tabId'],
]);

it('deletes a note', function () {
    $note = Note::factory()->for($this->user)->create();

    $this->deleteJson("/api/notes/{$note->id}")->assertNoContent();

    expect(Note::query()->count())->toBe(0);
});

it('answers 404 for another account\'s note and leaves it unchanged', function (string $method, string $suffix, array $body) {
    $note = Note::factory()->create(['title' => 'Theirs']);

    $this->json($method, "/api/notes/{$note->id}{$suffix}", $body)->assertNotFound();

    expect($note->fresh()?->title)->toBe('Theirs');
})->with([
    'edit' => ['PATCH', '', ['tabId' => null, 'title' => 'Mine', 'content' => '']],
    'delete' => ['DELETE', '', []],
    'move' => ['POST', '/move', ['afterId' => null]],
]);

it('asks to sign in for every endpoint', function (string $method, string $uri) {
    auth()->logout();

    $this->json($method, $uri)->assertUnauthorized();
})->with([
    ['GET', '/api/notes'],
    ['POST', '/api/notes'],
    ['PATCH', '/api/notes/00000000-0000-4000-8000-000000000001'],
    ['DELETE', '/api/notes/00000000-0000-4000-8000-000000000001'],
    ['POST', '/api/notes/00000000-0000-4000-8000-000000000001/move'],
    ['GET', '/api/note-tabs'],
    ['POST', '/api/note-tabs'],
    ['PATCH', '/api/note-tabs/00000000-0000-4000-8000-000000000001'],
    ['DELETE', '/api/note-tabs/00000000-0000-4000-8000-000000000001'],
]);
