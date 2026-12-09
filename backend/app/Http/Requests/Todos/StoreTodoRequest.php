<?php

declare(strict_types=1);

namespace App\Http\Requests\Todos;

use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Foundation\Http\FormRequest;

final class StoreTodoRequest extends FormRequest
{
    use OwnedCategory;

    /** @return array<string, list<mixed>> */
    public function rules(#[CurrentUser] User $user): array
    {
        return [
            'title' => ['required', 'string', 'max:120'],
            'priorityId' => ['sometimes', 'integer', 'between:1,4'],
            'categoryId' => ['sometimes', ...$this->ownedCategoryRules($user)],
        ];
    }

    /** @return array{title: string, priority_id: int, category_id: string|null} */
    public function attributesForTodo(): array
    {
        $categoryId = $this->input('categoryId');

        return [
            'title' => $this->string('title')->toString(),
            'priority_id' => $this->integer('priorityId', 2),
            'category_id' => is_string($categoryId) ? $categoryId : null,
        ];
    }
}
