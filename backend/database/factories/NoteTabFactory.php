<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\NoteTab;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<NoteTab> */
final class NoteTabFactory extends Factory
{
    protected $model = NoteTab::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'name' => ucfirst(fake()->unique()->word()),
        ];
    }
}
