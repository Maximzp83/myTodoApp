<?php

declare(strict_types=1);

namespace App\Actions\Auth;

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

final class SignIn
{
    private const int MAX_ATTEMPTS = 5;

    /**
     * Returns the account for a correct email and password. An unconfirmed account
     * cannot sign in; it gets a new confirmation link instead, because the first one
     * expires. Each failed attempt counts towards a limit per email and address.
     *
     * @throws ValidationException
     */
    public function __invoke(string $email, string $password, string $ip): User
    {
        $key = 'sign-in:'.$email.'|'.$ip;
        if (RateLimiter::tooManyAttempts($key, self::MAX_ATTEMPTS)) {
            $seconds = RateLimiter::availableIn($key);
            throw ValidationException::withMessages([
                'email' => __('auth.throttle', ['seconds' => $seconds, 'minutes' => (int) ceil($seconds / 60)]),
            ]);
        }

        $user = User::query()->where('email', $email)->first();
        if ($user === null || ! Hash::check($password, $user->password)) {
            RateLimiter::hit($key);
            throw ValidationException::withMessages(['email' => __('auth.failed')]);
        }

        if (! $user->hasVerifiedEmail()) {
            RateLimiter::hit($key);
            $user->sendEmailVerificationNotification();
            throw ValidationException::withMessages([
                'email' => 'Confirm your email first. We sent a new confirmation link to '.$email.'.',
            ]);
        }

        RateLimiter::clear($key);

        return $user;
    }
}
