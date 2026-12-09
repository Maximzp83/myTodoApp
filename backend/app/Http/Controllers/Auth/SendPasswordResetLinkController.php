<?php

declare(strict_types=1);

namespace App\Http\Controllers\Auth;

use App\Actions\Auth\SendPasswordResetLink;
use App\Http\Requests\Auth\PasswordResetLinkRequest;
use Illuminate\Http\Response;

final class SendPasswordResetLinkController
{
    public function __invoke(PasswordResetLinkRequest $request, SendPasswordResetLink $send): Response
    {
        $send($request->email());

        return response()->noContent();
    }
}
