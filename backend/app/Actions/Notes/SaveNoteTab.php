<?php

declare(strict_types=1);

namespace App\Actions\Notes;

use App\Models\NoteTab;
use App\Models\User;
use App\Rules\UniqueNameInAccount;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Validation\ValidationException;

final class SaveNoteTab
{
    /**
     * Creates a tab, or renames the given one. Validation has checked the name; the
     * unique index still catches a second device saving the same name at once.
     *
     * @throws ValidationException
     */
    public function __invoke(User $user, string $name, ?NoteTab $tab = null): NoteTab
    {
        try {
            if ($tab === null) {
                return $user->noteTabs()->create(['name' => $name]);
            }
            $tab->update(['name' => $name]);

            return $tab;
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['name' => UniqueNameInAccount::TAB]);
        }
    }
}
