<?php

declare(strict_types=1);

namespace App\Actions\Auth;

use Illuminate\Support\Facades\Password;

final class SendPasswordResetLink
{
    /**
     * Emails a link to set a new password, if an account uses this email. The answer
     * is the same either way, so nobody learns which emails have accounts; a second
     * request within a minute sends nothing.
     */
    public function __invoke(string $email): void
    {
        Password::sendResetLink(['email' => $email]);
    }
}
