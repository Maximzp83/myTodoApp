<?php

declare(strict_types=1);

use App\Http\Controllers\Auth\ConfirmEmailController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\Auth\SignInController;
use App\Http\Controllers\Auth\SignOutController;
use App\Http\Controllers\CurrentUserController;
use Illuminate\Support\Facades\Route;

// The Vue app and these endpoints share one origin, so they use the web middleware:
// the session cookie and protection against requests from other sites. Firebase
// Hosting forwards only /api/** to this service. Stateless endpoints are in api.php.
Route::prefix('api')->group(function () {
    Route::get('/user', CurrentUserController::class)->middleware('auth');
    Route::post('/register', RegisterController::class)->middleware('throttle:register');
    Route::post('/login', SignInController::class);
    Route::post('/logout', SignOutController::class);
    // The signature already protects the link; the limit is a second line of defence.
    Route::get('/email/verify/{id}/{hash}', ConfirmEmailController::class)
        ->middleware('throttle:60,1')
        ->name('verification.verify');
});
