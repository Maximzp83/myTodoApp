<?php

declare(strict_types=1);

namespace App\Http\Controllers\Auth;

use App\Actions\Auth\ResetPassword;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Http\Resources\UserResource;
use Illuminate\Support\Facades\Auth;

/** The new password signs this browser in, as a confirmation link does. */
final class ResetPasswordController
{
    public function __invoke(ResetPasswordRequest $request, ResetPassword $reset): UserResource
    {
        $user = $reset($request->email(), $request->token(), $request->password());
        Auth::login($user);
        $request->session()->regenerate();

        return new UserResource($user);
    }
}
