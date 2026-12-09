<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Note;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Note */
final class NotePositionResource extends JsonResource
{
    /** @return array{id: string, position: int} */
    public function toArray(Request $request): array
    {
        return ['id' => $this->id, 'position' => $this->position];
    }
}
