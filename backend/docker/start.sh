#!/bin/sh
set -e

# Cache configuration, routes, and events with this instance's environment variables.
# Not `artisan optimize`: it also caches Blade views, and the API has none.
php artisan config:cache
php artisan route:cache
php artisan event:cache

exec frankenphp run --config /etc/frankenphp/Caddyfile --adapter caddyfile
