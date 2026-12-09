<?php

declare(strict_types=1);

use App\Models\User;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;

beforeEach(fn () => Notification::fake());

function registerAndGetLink(object $test): array
{
    $test->postJson('/api/register', ['email' => 'new@example.com', 'password' => 'password123'])
        ->assertCreated();
    $user = User::query()->sole();

    return [$user, confirmationPath($user)];
}

it('confirms the email from the link, signs the browser in, and returns to the app', function () {
    [$user, $path] = registerAndGetLink($this);

    $this->get($path)->assertRedirect('/');

    expect($user->fresh()?->hasVerifiedEmail())->toBeTrue();
    $this->assertAuthenticatedAs($user);
    $this->getJson('/api/user')->assertExactJson(['id' => $user->id, 'email' => 'new@example.com']);
});

it('lets the account sign in with its password after confirmation', function () {
    [, $path] = registerAndGetLink($this);
    $this->get($path);
    $this->postJson('/api/logout')->assertNoContent();

    $this->postJson('/api/login', ['email' => 'new@example.com', 'password' => 'password123'])->assertOk();
});

it('does not sign in again from a link that was already used', function () {
    [$user, $path] = registerAndGetLink($this);
    $this->get($path);
    $this->postJson('/api/logout');

    $this->get($path)->assertRedirect('/?email-confirmation=already-confirmed');
    $this->assertGuest();
    expect($user->fresh()?->hasVerifiedEmail())->toBeTrue();
});

it('rejects a link that was changed, expired, or made for another email', function (Closure $breakLink) {
    [$user, $path] = registerAndGetLink($this);

    $this->get($breakLink($path, $user))->assertRedirect('/?email-confirmation=invalid');

    $this->assertGuest();
    expect($user->fresh()?->hasVerifiedEmail())->toBeFalse();
})->with([
    'changed signature' => [fn (string $path) => str_replace('signature=', 'signature=0', $path)],
    'expired' => [function (string $path) {
        test()->travel(61)->minutes();

        return $path;
    }],
    'another email' => [fn (string $path, User $user) => URL::temporarySignedRoute(
        'verification.verify',
        now()->addHour(),
        ['id' => $user->id, 'hash' => sha1('other@example.com')],
        absolute: false,
    )],
    'unknown account' => [fn () => URL::temporarySignedRoute(
        'verification.verify',
        now()->addHour(),
        ['id' => 'not-a-uuid', 'hash' => sha1('new@example.com')],
        absolute: false,
    )],
]);
