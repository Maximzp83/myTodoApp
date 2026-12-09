<?php

declare(strict_types=1);

namespace App\Http\Requests\Notes;

use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Creates a note, or replaces the tab, title, and content of the one in the route.
 * A note may have an empty title and content: a new note starts empty.
 */
final class NoteRequest extends FormRequest
{
    /** @return array<string, list<mixed>> */
    public function rules(#[CurrentUser] User $user): array
    {
        return [
            // Null is the built-in General tab.
            'tabId' => ['present', 'nullable', 'uuid', Rule::exists('note_tabs', 'id')->where('user_id', $user->id)],
            // An empty string arrives as null.
            'title' => ['present', 'nullable', 'string', 'max:120'],
            // Kept as typed, without trimming (see bootstrap/app.php).
            'content' => ['present', 'nullable', 'string', 'max:10000'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return ['tabId.exists' => 'Choose one of your tabs.'];
    }

    /** @return array{tab_id: string|null, title: string, content: string} */
    public function attributesForNote(): array
    {
        $tabId = $this->input('tabId');

        return [
            'tab_id' => is_string($tabId) ? $tabId : null,
            'title' => $this->string('title')->toString(),
            'content' => $this->string('content')->toString(),
        ];
    }
}
