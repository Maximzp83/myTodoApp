<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Todo;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Todo */
final class TodoResource extends JsonResource
{
    /**
     * The shape of the app's Todo type (src/types/todo.ts).
     *
     * @return array{id: string, title: string, completed: bool, createdAt: string, priorityId: int, categoryId: string|null, note: string|null}
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'completed' => $this->completed,
            // ISO 8601 with microseconds, like Supabase sent.
            'createdAt' => $this->created_at->toIso8601ZuluString('microsecond'),
            'priorityId' => $this->priority_id,
            'categoryId' => $this->category_id,
            'note' => $this->note,
        ];
    }
}
