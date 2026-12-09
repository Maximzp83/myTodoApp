<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Todo;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Todo> */
final class TodoFactory extends Factory
{
    protected $model = Todo::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'title' => rtrim(fake()->sentence(4), '.'),
        ];
    }

    public function completed(): self
    {
        return $this->state(['completed' => true]);
    }
}
