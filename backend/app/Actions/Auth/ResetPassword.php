<?php

declare(strict_types=1);

namespace App\Actions\Auth;

use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;

final class ResetPassword
{
    public const string INVALID_LINK = 'This password reset link is invalid or has expired. Request a new one.';

    /**
     * Sets a new password with the token from a reset link; the link works once. It
     * also confirms the email, which the link proves, and signs out every session of
     * the account, in case someone else knew the old password.
     *
     * @throws ValidationException when the link is invalid, used, or expired
     */
    public function __invoke(string $email, string $token, string $password): User
    {
        $reset = null;
        Password::reset(
            ['email' => $email, 'token' => $token, 'password' => $password],
            function (User $user, string $password) use (&$reset): void {
                $user->password = $password;
                if (! $user->hasVerifiedEmail()) {
                    $user->forceFill(['email_verified_at' => now()]);
                }
                $user->save();
                DB::table('sessions')->where('user_id', $user->getKey())->delete();
                event(new PasswordReset($user));
                $reset = $user;
            },
        );

        if (! $reset instanceof User) {
            throw ValidationException::withMessages(['token' => self::INVALID_LINK]);
        }

        return $reset;
    }
}
