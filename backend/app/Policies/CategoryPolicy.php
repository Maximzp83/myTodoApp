<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Category;
use App\Models\User;
use Illuminate\Auth\Access\Response;

final class CategoryPolicy
{
    /** Another account's category answers 404, so its existence is not revealed. */
    public function modify(User $user, Category $category): Response
    {
        return $user->id === $category->user_id ? Response::allow() : Response::denyAsNotFound();
    }
}
