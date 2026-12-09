<?php

declare(strict_types=1);

namespace App\Rules;

use App\Models\Category;
use App\Models\User;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** Category names are unique within an account, in any letter case. */
final readonly class UniqueCategoryName implements ValidationRule
{
    public const string MESSAGE = 'A category with this name already exists.';

    public function __construct(private User $user, private ?Category $ignore = null) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value)) {
            return;
        }

        $taken = $this->user->categories()
            ->whereRaw('lower(name) = lower(?)', [$value])
            ->when($this->ignore, fn ($query, Category $category) => $query->whereKeyNot($category->getKey()))
            ->exists();
        if ($taken) {
            $fail(self::MESSAGE);
        }
    }
}
