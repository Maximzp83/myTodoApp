<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Note;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Note> */
final class NoteFactory extends Factory
{
    protected $model = Note::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'title' => rtrim(fake()->sentence(3), '.'),
            'content' => fake()->paragraph(),
        ];
    }

    /** Notes in the given order: the first gets position 1. */
    public function inOrder(int $position): self
    {
        return $this->state(['position' => $position]);
    }
}
