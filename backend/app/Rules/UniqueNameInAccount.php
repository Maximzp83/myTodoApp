<?php

declare(strict_types=1);

namespace App\Rules;

use App\Models\Category;
use App\Models\NoteTab;
use App\Models\User;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** Category and tab names are unique within an account, in any letter case. */
final readonly class UniqueNameInAccount implements ValidationRule
{
    public const string CATEGORY = 'A category with this name already exists.';

    public const string TAB = 'A tab with this name already exists.';

    /** @param HasMany<Category, User>|HasMany<NoteTab, User> $records */
    public function __construct(
        private HasMany $records,
        private string $message,
        private ?Model $ignore = null,
    ) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value)) {
            return;
        }

        $taken = $this->records->getQuery()
            ->whereRaw('lower(name) = lower(?)', [$value])
            ->when($this->ignore, fn ($query, Model $record) => $query->whereKeyNot($record->getKey()))
            ->exists();
        if ($taken) {
            $fail($this->message);
        }
    }
}
