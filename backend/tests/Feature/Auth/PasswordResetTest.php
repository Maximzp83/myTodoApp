<?php

declare(strict_types=1);

use App\Actions\Auth\ResetPassword as ResetPasswordAction;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Testing\TestResponse;

beforeEach(fn () => Notification::fake());

/** The token in the reset link emailed to the account. */
function emailedResetLink(User $user): string
{
    $link = null;
    Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $notification) use ($user, &$link): bool {
        $link = $notification->toMail($user)->actionUrl;

        return true;
    });

    return (string) $link;
}

function resetPassword(string $email, string $token, string $password = 'new-password'): TestResponse
{
    return test()->postJson('/api/reset-password', ['email' => $email, 'token' => $token, 'password' => $password]);
}

it('emails a link that opens the app with the token and the email', function () {
    $user = User::factory()->create(['email' => 'me@example.com']);

    $this->postJson('/api/forgot-password', ['email' => ' Me@Example.com '])->assertNoContent();

    $link = emailedResetLink($user);
    expect($link)->toStartWith(config('app.url').'/?password-reset=')->toEndWith('&email=me%40example.com');
    parse_str((string) parse_url($link, PHP_URL_QUERY), $query);
    expect(Password::tokenExists($user, (string) $query['password-reset']))->toBeTrue();
});

it('answers the same for an email without an account and sends nothing', function () {
    $this->postJson('/api/forgot-password', ['email' => 'nobody@example.com'])->assertNoContent();

    Notification::assertNothingSent();
});

it('sends at most one link a minute to the same email', function () {
    $user = User::factory()->create(['email' => 'me@example.com']);

    $this->postJson('/api/forgot-password', ['email' => 'me@example.com'])->assertNoContent();
    $this->postJson('/api/forgot-password', ['email' => 'me@example.com'])->assertNoContent();
    Notification::assertSentToTimes($user, ResetPassword::class, 1);

    $this->travel(61)->seconds();
    $this->postJson('/api/forgot-password', ['email' => 'me@example.com'])->assertNoContent();
    Notification::assertSentToTimes($user, ResetPassword::class, 2);
});

it('limits reset emails from one address because each sends an email', function () {
    config(['auth.password_reset_emails_per_hour' => 2]);

    foreach (['a@example.com', 'b@example.com'] as $email) {
        $this->postJson('/api/forgot-password', ['email' => $email])->assertNoContent();
    }
    $this->postJson('/api/forgot-password', ['email' => 'c@example.com'])->assertTooManyRequests();
});

it('sets the new password, signs in, and accepts the link only once', function () {
    $user = User::factory()->create(['email' => 'me@example.com']);
    $token = Password::createToken($user);

    resetPassword('Me@Example.com', $token)
        ->assertOk()
        ->assertExactJson(['id' => $user->id, 'email' => 'me@example.com'])
        ->assertCookie('__session');

    $this->assertAuthenticatedAs($user);
    expect(Hash::check('new-password', (string) $user->fresh()?->password))->toBeTrue();
    resetPassword('me@example.com', $token, 'another-password')
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['token' => ResetPasswordAction::INVALID_LINK]);
    expect(Hash::check('new-password', (string) $user->fresh()?->password))->toBeTrue();
});

it('rejects a wrong, expired, or another account\'s link and keeps the password', function (Closure $attempt) {
    $user = User::factory()->create(['email' => 'me@example.com']);
    $other = User::factory()->create(['email' => 'other@example.com']);

    $attempt($user, $other)
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['token' => ResetPasswordAction::INVALID_LINK]);

    $this->assertGuest();
    expect(Hash::check('password123', (string) $user->fresh()?->password))->toBeTrue();
})->with([
    'wrong token' => [fn (User $user) => resetPassword($user->email, str_repeat('a', 64))],
    'expired' => [function (User $user) {
        $token = Password::createToken($user);
        test()->travel(61)->minutes();

        return resetPassword($user->email, $token);
    }],
    'another account\'s token' => [fn (User $user, User $other) => resetPassword($user->email, Password::createToken($other))],
]);

it('confirms the email of an account that had not confirmed it', function () {
    $user = User::factory()->unverified()->create();

    resetPassword($user->email, Password::createToken($user))->assertOk();

    expect($user->fresh()?->hasVerifiedEmail())->toBeTrue();
});

it('signs out every other session of the account', function () {
    $user = User::factory()->create();
    $other = User::factory()->create();
    foreach ([[$user, 'phone'], [$user, 'laptop'], [$other, 'theirs']] as [$owner, $id]) {
        DB::table('sessions')->insert(['id' => $id, 'user_id' => $owner->id, 'payload' => '', 'last_activity' => time()]);
    }

    resetPassword($user->email, Password::createToken($user))->assertOk();

    expect(DB::table('sessions')->pluck('id')->all())->toBe(['theirs']);
});

it('requires a new password of 8 to 72 characters', function (string $password) {
    $user = User::factory()->create();

    resetPassword($user->email, Password::createToken($user), $password)
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['password']);
})->with([
    'too short' => ['short'],
    'too long' => [str_repeat('a', 73)],
]);
