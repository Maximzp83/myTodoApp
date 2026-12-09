<?php

declare(strict_types=1);

namespace App\Actions\Auth;

enum EmailConfirmation: string
{
    case Confirmed = 'confirmed';
    case AlreadyConfirmed = 'already-confirmed';
    case Invalid = 'invalid';
}
