<?php

declare(strict_types=1);

namespace App\Actions\Auth;

use App\Models\User;
use Illuminate\Auth\Events\Registered;

final class RegisterUser
{
    /**
     * Creates an account that can sign in only after its email is confirmed.
     * The Registered event sends the confirmation link.
     */
    public function __invoke(string $email, string $password): User
    {
        $user = User::query()->create(['email' => $email, 'password' => $password]);
        event(new Registered($user));

        return $user;
    }
}
