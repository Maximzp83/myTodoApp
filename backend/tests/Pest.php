<?php

declare(strict_types=1);

use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

pest()->extend(TestCase::class)->use(LazilyRefreshDatabase::class)->in('Feature');

/**
 * The path and query of the confirmation link in the last VerifyEmail notification
 * sent to the user, as the browser requests it through the app's address.
 */
function confirmationPath(User $user): string
{
    $url = null;
    Notification::assertSentTo(
        $user,
        VerifyEmail::class,
        function (VerifyEmail $notification) use ($user, &$url): bool {
            $url = $notification->toMail($user)->actionUrl;

            return true;
        },
    );
    expect($url)->toBeString()->toStartWith(config('app.url').'/api/email/verify/');
    $parts = parse_url((string) $url);

    return ($parts['path'] ?? '').'?'.($parts['query'] ?? '');
}
