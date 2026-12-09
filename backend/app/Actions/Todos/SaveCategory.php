<?php

declare(strict_types=1);

namespace App\Actions\Todos;

use App\Models\Category;
use App\Models\User;
use App\Rules\UniqueNameInAccount;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Validation\ValidationException;

final class SaveCategory
{
    /**
     * Creates a category, or renames the given one. Validation has checked the name;
     * the unique index still catches a second device saving the same name at once.
     *
     * @throws ValidationException
     */
    public function __invoke(User $user, string $name, ?Category $category = null): Category
    {
        try {
            if ($category === null) {
                return $user->categories()->create(['name' => $name]);
            }
            $category->update(['name' => $name]);

            return $category;
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['name' => UniqueNameInAccount::CATEGORY]);
        }
    }
}
