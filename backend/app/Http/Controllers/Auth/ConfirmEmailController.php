<?php

declare(strict_types=1);

namespace App\Http\Controllers\Auth;

use App\Actions\Auth\ConfirmEmail;
use App\Actions\Auth\EmailConfirmation;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\URL;

/**
 * Opened from the link in the confirmation email. Like Supabase did, a first
 * confirmation also signs the browser in; every outcome returns to the app.
 */
final class ConfirmEmailController
{
    public function __invoke(Request $request, string $id, string $hash, ConfirmEmail $confirm): RedirectResponse
    {
        // The link is signed without its host: the API sees the Cloud Run address,
        // not the domain the link was sent with.
        $result = URL::hasValidRelativeSignature($request)
            ? $confirm($id, $hash)
            : EmailConfirmation::Invalid;

        if ($result === EmailConfirmation::Confirmed) {
            Auth::loginUsingId($id);
            $request->session()->regenerate();

            return new RedirectResponse('/');
        }

        // A relative address keeps the browser on the app it came from.
        return new RedirectResponse('/?email-confirmation='.$result->value);
    }
}
