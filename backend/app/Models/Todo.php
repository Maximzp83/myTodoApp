<?php

declare(strict_types=1);

namespace App\Models;

use Database\Factories\TodoFactory;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class Todo extends Model
{
    /** @use HasFactory<TodoFactory> */
    use HasFactory, HasUuids;

    public const UPDATED_AT = null;

    // Keeps microseconds: tasks are sorted by creation time.
    protected $dateFormat = 'Y-m-d H:i:s.uP';

    protected $fillable = ['title', 'completed', 'priority_id', 'category_id', 'note'];

    protected $attributes = ['completed' => false, 'priority_id' => 2];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['completed' => 'boolean', 'priority_id' => 'integer'];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
