<?php

declare(strict_types=1);

namespace App\Http\Requests\Todos;

use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Foundation\Http\FormRequest;

/** Changes any of: completed, category, note. Fields that are not sent stay as they are. */
final class UpdateTodoRequest extends FormRequest
{
    use OwnedCategory;

    /** @return array<string, list<mixed>> */
    public function rules(#[CurrentUser] User $user): array
    {
        return [
            'completed' => ['sometimes', 'boolean'],
            'categoryId' => ['sometimes', ...$this->ownedCategoryRules($user)],
            // Kept as typed, without trimming (see bootstrap/app.php); null removes it.
            'note' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ];
    }

    /** @return array<string, mixed> */
    public function changes(): array
    {
        $changes = [];
        if ($this->has('completed')) {
            $changes['completed'] = $this->boolean('completed');
        }
        if ($this->has('categoryId')) {
            $changes['category_id'] = $this->input('categoryId');
        }
        if ($this->has('note')) {
            $changes['note'] = $this->input('note');
        }

        return $changes;
    }
}
