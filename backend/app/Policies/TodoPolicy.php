<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Todo;
use App\Models\User;
use Illuminate\Auth\Access\Response;

final class TodoPolicy
{
    /** Another account's task answers 404, so its existence is not revealed. */
    public function modify(User $user, Todo $todo): Response
    {
        return $user->id === $todo->user_id ? Response::allow() : Response::denyAsNotFound();
    }
}
