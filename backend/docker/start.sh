#!/bin/sh
set -e

# Cache configuration, routes, and events with this instance's environment variables.
php artisan optimize

exec frankenphp run --config /etc/frankenphp/Caddyfile --adapter caddyfile
