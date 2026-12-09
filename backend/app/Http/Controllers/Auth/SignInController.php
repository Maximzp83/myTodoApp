<?php

declare(strict_types=1);

namespace App\Http\Controllers\Auth;

use App\Actions\Auth\SignIn;
use App\Http\Requests\Auth\SignInRequest;
use App\Http\Resources\UserResource;
use Illuminate\Support\Facades\Auth;

final class SignInController
{
    public function __invoke(SignInRequest $request, SignIn $signIn): UserResource
    {
        $user = $signIn($request->email(), $request->password(), (string) $request->ip());
        Auth::login($user);
        $request->session()->regenerate();

        return new UserResource($user);
    }
}
