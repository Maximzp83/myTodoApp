<?php

declare(strict_types=1);

namespace App\Http\Requests\Notes;

use Illuminate\Foundation\Http\FormRequest;

/** Places the note in the route right after another note, or first when afterId is null. */
final class MoveNoteRequest extends FormRequest
{
    /** @return array<string, list<string>> */
    public function rules(): array
    {
        // ReorderNote checks that the other note is the account's, under its lock.
        return ['afterId' => ['present', 'nullable', 'uuid']];
    }

    public function afterId(): ?string
    {
        $afterId = $this->input('afterId');

        return is_string($afterId) ? $afterId : null;
    }
}
