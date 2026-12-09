<?php

declare(strict_types=1);

namespace App\Http\Requests\Todos;

use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

/**
 * Without `category`, completed tasks of every category; `category=none`, those
 * without a category; otherwise those in the category with that id.
 */
final class DeleteCompletedTodosRequest extends FormRequest
{
    /** @return array<string, list<mixed>> */
    public function rules(): array
    {
        return [
            'category' => ['sometimes', 'string', function (string $attribute, mixed $value, Closure $fail): void {
                if ($value !== 'none' && ! (is_string($value) && Str::isUuid($value))) {
                    $fail('The category must be "none" or a category id.');
                }
            }],
        ];
    }

    public function category(): ?string
    {
        $category = $this->query('category');

        return is_string($category) ? $category : null;
    }
}
