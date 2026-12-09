<?php

declare(strict_types=1);

use App\Models\Note;
use App\Models\NoteTab;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

// The database keeps these rules even for code that skips validation, as the
// Supabase schema did (supabase/tests/ownership.sql).

it('does not store a note in another account\'s tab', function () {
    $theirs = NoteTab::factory()->create();

    expect(fn () => Note::factory()->create(['tab_id' => $theirs->id]))
        ->toThrow(QueryException::class, 'notes_tab_owner');
});

it('rejects values outside the limits', function (Closure $write, string $constraint) {
    expect($write)->toThrow(QueryException::class, $constraint);
})->with([
    'untrimmed title' => [fn () => Note::factory()->create(['title' => 'Padded ']), 'notes_title_check'],
    'content over 10000' => [fn () => Note::factory()->create(['content' => str_repeat('a', 10001)]), 'notes_content_check'],
    'tab name over 50' => [fn () => NoteTab::factory()->create(['name' => str_repeat('a', 51)]), 'note_tabs_name_check'],
]);

it('keeps tab names unique per account in any letter case', function () {
    $user = User::factory()->create();
    NoteTab::factory()->for($user)->create(['name' => 'Ideas']);

    expect(fn () => NoteTab::factory()->for($user)->create(['name' => 'ideas']))
        ->toThrow(QueryException::class, 'note_tabs_owner_name');
});

it('removes an account\'s tabs and notes with the account', function () {
    $user = User::factory()->create();
    $tab = NoteTab::factory()->for($user)->create();
    Note::factory()->for($user)->create(['tab_id' => $tab->id]);

    $user->delete();

    expect(DB::table('note_tabs')->count())->toBe(0)
        ->and(DB::table('notes')->count())->toBe(0);
});
