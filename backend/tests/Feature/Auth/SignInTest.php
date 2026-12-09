<?php

declare(strict_types=1);

use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\Facades\Notification;

beforeEach(fn () => Notification::fake());

it('signs in a confirmed account with any letter case of its email', function () {
    $user = User::factory()->create(['email' => 'me@example.com']);

    $this->postJson('/api/login', ['email' => 'Me@Example.com', 'password' => 'password123'])
        ->assertOk()
        ->assertExactJson(['id' => $user->id, 'email' => 'me@example.com'])
        ->assertCookie('__session');
    $this->assertAuthenticatedAs($user);
});

it('rejects a wrong password and an unknown email with the same message', function (string $email, string $password) {
    User::factory()->create(['email' => 'me@example.com']);

    $this->postJson('/api/login', ['email' => $email, 'password' => $password])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email' => 'These credentials do not match our records.']);
    $this->assertGuest();
})->with([
    'wrong password' => ['me@example.com', 'wrong-password'],
    'unknown email' => ['nobody@example.com', 'password123'],
]);

it('does not sign in an unconfirmed account and sends it a new confirmation link', function () {
    $user = User::factory()->unverified()->create(['email' => 'me@example.com']);

    $this->postJson('/api/login', ['email' => 'me@example.com', 'password' => 'password123'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors([
            'email' => 'Confirm your email first. We sent a new confirmation link to me@example.com.',
        ]);
    $this->assertGuest();
    Notification::assertSentToTimes($user, VerifyEmail::class, 1);
});

it('blocks an email after five failed attempts, even with the right password', function () {
    User::factory()->create(['email' => 'me@example.com']);
    foreach (range(1, 5) as $attempt) {
        $this->postJson('/api/login', ['email' => 'me@example.com', 'password' => 'wrong-password'])
            ->assertUnprocessable();
    }

    $this->postJson('/api/login', ['email' => 'me@example.com', 'password' => 'password123'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email' => 'Too many login attempts.']);
    $this->assertGuest();
});
