<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Note;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Note */
final class NoteResource extends JsonResource
{
    /**
     * The shape of the app's Note type (src/types/note.ts).
     *
     * @return array{id: string, tabId: string|null, title: string, content: string, createdAt: string, position: int}
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tabId' => $this->tab_id,
            'title' => $this->title,
            'content' => $this->content,
            // ISO 8601 with microseconds, like Supabase sent.
            'createdAt' => $this->created_at->toIso8601ZuluString('microsecond'),
            'position' => $this->position,
        ];
    }
}
