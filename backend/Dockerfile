# syntax=docker/dockerfile:1

# FrankenPHP serves Laravel through the Caddy web server. SERVER_NAME=:8080 makes it
# listen on plain HTTP: Cloud Run terminates HTTPS in front of the container.
FROM dunglas/frankenphp:1-php8.5-alpine AS base
RUN install-php-extensions pdo_pgsql intl zip
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
ENV SERVER_NAME=:8080
WORKDIR /app
EXPOSE 8080

# Local development: compose.yaml mounts the code into /app.
FROM base AS dev

# Production image for Cloud Run.
FROM base AS prod
# The connection itself comes from DB_URL; see .env.example for why the rest is set.
ENV APP_NAME=Notivo \
    APP_ENV=production \
    APP_DEBUG=false \
    LOG_CHANNEL=stderr \
    DB_CONNECTION=pgsql \
    SESSION_DRIVER=database \
    SESSION_SECURE_COOKIE=true \
    CACHE_STORE=database \
    QUEUE_CONNECTION=sync
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction
COPY . .
RUN composer dump-autoload --no-dev --optimize --classmap-authoritative --no-interaction
CMD ["docker/start.sh"]
