<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Note;
use App\Models\User;
use Illuminate\Auth\Access\Response;

final class NotePolicy
{
    /** Another account's note answers 404, so its existence is not revealed. */
    public function modify(User $user, Note $note): Response
    {
        return $user->id === $note->user_id ? Response::allow() : Response::denyAsNotFound();
    }
}
