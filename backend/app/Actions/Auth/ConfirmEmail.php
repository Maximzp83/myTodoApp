<?php

declare(strict_types=1);

namespace App\Actions\Auth;

use App\Models\User;
use Illuminate\Auth\Events\Verified;
use Illuminate\Support\Str;

final class ConfirmEmail
{
    /**
     * Confirms the email of the account from a confirmation link whose signature has
     * already been checked. The hash ties the link to the email it was sent to.
     */
    public function __invoke(string $id, string $hash): EmailConfirmation
    {
        $user = Str::isUuid($id) ? User::query()->find($id) : null;
        if ($user === null || ! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            return EmailConfirmation::Invalid;
        }

        if ($user->hasVerifiedEmail()) {
            return EmailConfirmation::AlreadyConfirmed;
        }

        $user->markEmailAsVerified();
        event(new Verified($user));

        return EmailConfirmation::Confirmed;
    }
}
