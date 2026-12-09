<?php

declare(strict_types=1);

namespace App\Http\Requests\Notes;

use App\Models\NoteTab;
use App\Models\User;
use App\Rules\UniqueNameInAccount;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Foundation\Http\FormRequest;

/** Creates a tab, or renames the one in the route. */
final class NoteTabRequest extends FormRequest
{
    /** @return array<string, list<mixed>> */
    public function rules(#[CurrentUser] User $user): array
    {
        $tab = $this->route('noteTab');

        return [
            'name' => [
                'required', 'string', 'max:50',
                new UniqueNameInAccount(
                    $user->noteTabs(),
                    UniqueNameInAccount::TAB,
                    $tab instanceof NoteTab ? $tab : null,
                ),
            ],
        ];
    }

    public function name(): string
    {
        return $this->string('name')->toString();
    }
}
