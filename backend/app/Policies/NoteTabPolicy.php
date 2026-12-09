<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\NoteTab;
use App\Models\User;
use Illuminate\Auth\Access\Response;

final class NoteTabPolicy
{
    /** Another account's tab answers 404, so its existence is not revealed. */
    public function modify(User $user, NoteTab $noteTab): Response
    {
        return $user->id === $noteTab->user_id ? Response::allow() : Response::denyAsNotFound();
    }
}
