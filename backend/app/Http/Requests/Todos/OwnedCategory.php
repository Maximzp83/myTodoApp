<?php

declare(strict_types=1);

namespace App\Http\Requests\Todos;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Rules for a category id that must belong to the account, or be null.
 *
 * @phpstan-require-extends FormRequest
 */
trait OwnedCategory
{
    /** @return list<mixed> */
    private function ownedCategoryRules(User $user): array
    {
        return ['nullable', 'uuid', Rule::exists('categories', 'id')->where('user_id', $user->id)];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return ['categoryId.exists' => 'Choose one of your categories.'];
    }
}
