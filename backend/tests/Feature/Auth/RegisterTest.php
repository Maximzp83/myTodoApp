<?php

declare(strict_types=1);

use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\Facades\Notification;

beforeEach(fn () => Notification::fake());

it('creates an unconfirmed account and sends a confirmation link without signing in', function () {
    $this->postJson('/api/register', ['email' => ' New@Example.com ', 'password' => 'password123'])
        ->assertCreated()
        ->assertJson(['email' => 'new@example.com'])
        ->assertJsonStructure(['id', 'email']);

    $user = User::query()->sole();
    expect($user->email)->toBe('new@example.com')
        ->and($user->hasVerifiedEmail())->toBeFalse()
        ->and($user->password)->not->toBe('password123');
    Notification::assertSentToTimes($user, VerifyEmail::class, 1);
    $this->assertGuest();
});

it('rejects an email that is already registered in any letter case', function () {
    User::factory()->create(['email' => 'taken@example.com']);

    $this->postJson('/api/register', ['email' => 'Taken@Example.com', 'password' => 'password123'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email' => 'already been taken']);
    expect(User::query()->count())->toBe(1);
});

it('rejects an invalid email and a password shorter than 8 characters', function () {
    $this->postJson('/api/register', ['email' => 'not-an-email', 'password' => 'short'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email', 'password' => 'at least 8']);
    Notification::assertNothingSent();
});

it('limits registrations from one address because each sends an email', function () {
    config(['auth.registrations_per_hour' => 2]);
    foreach (['one', 'two'] as $name) {
        $this->postJson('/api/register', ['email' => "{$name}@example.com", 'password' => 'password123'])
            ->assertCreated();
    }

    $this->postJson('/api/register', ['email' => 'three@example.com', 'password' => 'password123'])
        ->assertTooManyRequests();
});
