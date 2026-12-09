# Todo API

The JSON API for the Vue app in the repository root. It replaces Supabase step by step;
the plan and its decisions are in `../docs/decisions.md` (ADR-007) and
`../docs/backend-deploy.md`.

## Stack

- PHP 8.5 with `declare(strict_types=1)` in every file
- Laravel 13, API only: no Blade views, no frontend assets
- PostgreSQL 18 (Neon in production)
- Pest for tests, Larastan at level max, Pint for formatting
- FrankenPHP in Docker, deployed to Google Cloud Run

## Running it

PHP is not installed on the host; everything runs in Docker from this folder:

```sh
docker compose up -d --build            # API on http://localhost:8000, Mailpit on :8025
docker compose exec app composer setup  # first run: dependencies, .env, key, migrations
docker compose exec app composer verify # Pint, Larastan, Pest
```

Tests use the separate `todo_test` database, so they never touch development data.

## Code rules

- Controllers stay thin: validation in Form Requests, authorization in Policies,
  business logic in action classes under `app/Actions`.
- Every query for user data is scoped to the signed-in user. Another user's record
  answers 404, not 403, so its existence is not revealed.
- Responses are JSON with a stable shape that matches the frontend's TypeScript types:
  API Resources with camelCase fields. Request bodies use the same names.
- Do not use `@phpstan-ignore` or loosen `phpstan.neon` without a documented reason.
- Prefer Laravel and PHP features before adding a Composer package.

## Routes and accounts

- The Vue app calls the API from its own origin. Its endpoints are in `routes/web.php`
  under `/api`: they use the session cookie `__session` (the only cookie Firebase
  Hosting forwards) and Laravel's protection against cross-site requests.
  `routes/api.php` holds stateless endpoints, such as the health check.
- An account signs in only after its email is confirmed; the confirmation link signs
  the browser in. Links are signed without their host, because the API sees its Cloud
  Run address while links use `APP_URL`, the app's address.
- Emails are stored in lower case.

## API description

`openapi.json` describes the API; Scramble generates it from routes, Form Requests,
and Resources, and the Vue app generates its types from it. After changing an endpoint,
run `docker compose exec app composer api:export`, then `npm run api:types` in the
repository root, and commit both files. CI fails while either is out of date.

## Statelessness

Cloud Run instances keep nothing between requests and can stop at any time:

- sessions and cache live in the database;
- jobs, such as sending mail, run within the request (`QUEUE_CONNECTION=sync`);
- logs go to stderr;
- nothing is written to local files that must survive the request.

## Database

- Never edit a migration that has run in production; add a new one.
- PostgreSQL-specific SQL is allowed where the schema needs it; explain it in a comment.

## Verification

Before reporting a task as done, run `docker compose exec app composer verify` and,
for changes that the Vue app uses, the root `npm run verify`. Review `git diff`.
Do not commit unless asked.
