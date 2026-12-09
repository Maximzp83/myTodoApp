<?php

declare(strict_types=1);

namespace App\Providers;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        JsonResource::withoutWrapping();

        // Links in emails lead to the app's address (APP_URL), not to the address of
        // the service behind Firebase Hosting.
        URL::forceRootUrl(Config::string('app.url'));

        VerifyEmail::createUrlUsing(fn (User $user): string => url(URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes(Config::integer('auth.verification.expire', 60)),
            ['id' => $user->getKey(), 'hash' => sha1($user->getEmailForVerification())],
            absolute: false,
        )));

        // The reset link opens the app, which asks for the new password and sends it
        // with the token to POST /api/reset-password.
        ResetPassword::createUrlUsing(function (mixed $user, string $token): string {
            assert($user instanceof User);

            return url('/').'/?'.http_build_query([
                'password-reset' => $token,
                'email' => $user->getEmailForPasswordReset(),
            ]);
        });

        RateLimiter::for('register', fn (Request $request) => Limit::perHour(
            Config::integer('auth.registrations_per_hour'),
        )->by((string) $request->ip()));

        RateLimiter::for('password-reset-email', fn (Request $request) => Limit::perHour(
            Config::integer('auth.password_reset_emails_per_hour'),
        )->by((string) $request->ip()));
    }
}
