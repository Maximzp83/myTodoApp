<?php

declare(strict_types=1);

use App\Models\User;

it('returns the signed-in account', function () {
    $user = User::factory()->create(['email' => 'me@example.com']);

    $this->actingAs($user)
        ->getJson('/api/user')
        ->assertOk()
        ->assertExactJson(['id' => $user->id, 'email' => 'me@example.com']);
});

it('answers 401 without a session', function () {
    $this->getJson('/api/user')->assertUnauthorized();
});

it('signs out and ends the session', function () {
    $this->actingAs(User::factory()->create());

    $this->postJson('/api/logout')->assertNoContent();

    $this->assertGuest();
    $this->getJson('/api/user')->assertUnauthorized();
});

it('signs out without an error when nobody is signed in', function () {
    $this->postJson('/api/logout')->assertNoContent();
});
