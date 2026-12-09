<?php

declare(strict_types=1);

namespace App\Http\Requests\Todos;

use App\Models\Category;
use App\Models\User;
use App\Rules\UniqueCategoryName;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Foundation\Http\FormRequest;

/** Creates a category, or renames the one in the route. */
final class CategoryRequest extends FormRequest
{
    /** @return array<string, list<mixed>> */
    public function rules(#[CurrentUser] User $user): array
    {
        $category = $this->route('category');

        return [
            'name' => [
                'required', 'string', 'max:50',
                new UniqueCategoryName($user, $category instanceof Category ? $category : null),
            ],
        ];
    }

    public function name(): string
    {
        return $this->string('name')->toString();
    }
}
