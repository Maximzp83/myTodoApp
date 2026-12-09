<?php

declare(strict_types=1);

use App\Http\Controllers\Auth\ConfirmEmailController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\Auth\ResetPasswordController;
use App\Http\Controllers\Auth\SendPasswordResetLinkController;
use App\Http\Controllers\Auth\SignInController;
use App\Http\Controllers\Auth\SignOutController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\CurrentUserController;
use App\Http\Controllers\NoteController;
use App\Http\Controllers\NoteTabController;
use App\Http\Controllers\TodoController;
use Illuminate\Support\Facades\Route;

// The Vue app and these endpoints share one origin, so they use the web middleware:
// the session cookie and protection against requests from other sites. Firebase
// Hosting forwards only /api/** to this service. Stateless endpoints are in api.php.
Route::prefix('api')->group(function () {
    Route::middleware('auth')->group(function () {
        Route::get('/user', CurrentUserController::class);

        Route::get('/categories', [CategoryController::class, 'index']);
        Route::post('/categories', [CategoryController::class, 'store']);
        Route::patch('/categories/{category}', [CategoryController::class, 'update'])
            ->whereUuid('category')->can('modify', 'category');
        Route::delete('/categories/{category}', [CategoryController::class, 'destroy'])
            ->whereUuid('category')->can('modify', 'category');

        Route::get('/todos', [TodoController::class, 'index']);
        Route::post('/todos', [TodoController::class, 'store']);
        Route::delete('/todos/completed', [TodoController::class, 'destroyCompleted']);
        Route::patch('/todos/{todo}', [TodoController::class, 'update'])
            ->whereUuid('todo')->can('modify', 'todo');
        Route::delete('/todos/{todo}', [TodoController::class, 'destroy'])
            ->whereUuid('todo')->can('modify', 'todo');

        Route::get('/note-tabs', [NoteTabController::class, 'index']);
        Route::post('/note-tabs', [NoteTabController::class, 'store']);
        Route::patch('/note-tabs/{noteTab}', [NoteTabController::class, 'update'])
            ->whereUuid('noteTab')->can('modify', 'noteTab');
        Route::delete('/note-tabs/{noteTab}', [NoteTabController::class, 'destroy'])
            ->whereUuid('noteTab')->can('modify', 'noteTab');

        Route::get('/notes', [NoteController::class, 'index']);
        Route::post('/notes', [NoteController::class, 'store']);
        Route::patch('/notes/{note}', [NoteController::class, 'update'])
            ->whereUuid('note')->can('modify', 'note');
        Route::delete('/notes/{note}', [NoteController::class, 'destroy'])
            ->whereUuid('note')->can('modify', 'note');
        Route::post('/notes/{note}/move', [NoteController::class, 'move'])
            ->whereUuid('note')->can('modify', 'note');
    });

    Route::post('/register', RegisterController::class)->middleware('throttle:register');
    Route::post('/login', SignInController::class);
    Route::post('/logout', SignOutController::class);
    Route::post('/forgot-password', SendPasswordResetLinkController::class)->middleware('throttle:password-reset-email');
    // The token already protects the reset; the limit is a second line of defence.
    Route::post('/reset-password', ResetPasswordController::class)->middleware('throttle:60,1');
    // The signature already protects the link; the limit is a second line of defence.
    Route::get('/email/verify/{id}/{hash}', ConfirmEmailController::class)
        ->middleware('throttle:60,1')
        ->name('verification.verify');
});
