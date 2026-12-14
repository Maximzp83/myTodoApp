# Architecture Decisions

## ADR-001 — TypeScript

The project uses TypeScript with strict type checking.

Reason:
TypeScript provides compile-time contracts for both developers and AI agents.

---

## ADR-002 — Pinia owns Todo state

The Todo collection is owned by Pinia.

Components must not maintain duplicate Todo collections.

---

## ADR-003 — Persistence service

Browser persistence is isolated in `src/services/todoStorage.ts`.

Vue components must not directly access localStorage.

---

## ADR-004 — No UI framework

The project initially uses plain HTML and CSS.

Reason:
The purpose of the project is to evaluate Vue, TypeScript and AI-assisted development,
not a component library.

---

## ADR-005 — General note tab is built in

A note with no tab (`tab_id` is NULL) belongs to the General tab, which has no database row.

Reason:
Existing notes need no data migration, deleting a tab can move its notes with
`on delete set null`, and there is always at least one tab. This mirrors how tasks without
a category appear in Uncategorized.

Consequence:
General cannot be renamed or deleted, and its name is reserved for user tabs.

---

## ADR-006 — The database renumbers notes when one is moved

All notes of an account have one order, stored in `notes.position`; each tab shows its own
notes in that order. A move sends only its intent, "place this note right after that one",
to the `reorder_note` function, which renumbers the account's notes from the database's
current order in one transaction.

Reason:
A client that saved its whole list could silently undo a move made on another device from
an outdated list. Renumbering on the server keeps positions whole numbers without gaps, so
there is always room to place a note between two others.

Consequence:
Only `reorder_note` and the column default for new notes change positions; saving a note
never sends its position. A move may rewrite the positions of all the account's notes.
The Laravel API keeps this design: `ReorderNote` runs the same statement under the same
per-account lock, and `POST /api/notes/{id}/move` takes only the note to follow.

---

## ADR-007 — Laravel API on Cloud Run with Neon

The backend that replaces Supabase is a Laravel API in `backend/`. It is packaged as a
Docker image with FrankenPHP and runs on Google Cloud Run with at most one instance;
the database is PostgreSQL on Neon.

Reason:
Hosting must be free. Vercel runs PHP only through a community runtime whose repository
was archived in October 2026, and Render's free instances sleep and take about a minute
to wake. Cloud Run runs any container with official support, scales to zero, and stays
within its free tier for this app. Neon's free plan provides PostgreSQL, which the
current schema relies on (composite foreign keys, advisory locks).

Consequence:
An instance keeps no state between requests: sessions and cache live in the database,
mail is sent within the request, and logs go to stderr. A billing account is required;
`max-instances=1` caps usage and a budget alert warns about any charge. The first
request after an idle period waits for the container and the database to start. The
same image runs locally through `backend/compose.yaml`, so moving to another container
host changes only the deploy job.

---

## ADR-008 — The app is served by Firebase Hosting on its own domain

The app lives at `https://notivo.pp.ua`, served by Firebase Hosting from the API's Google
Cloud project. Hosting sends `/api/**` to the Cloud Run service, so the app and the API
share one address.

Reason:
On one address the API's session cookie is first-party and the browser needs no CORS,
which the cookie-based sign-in planned for the Laravel API relies on. Firebase Hosting
can forward a path to Cloud Run, serves static files for free within its quotas, and
attaches a custom domain with its own certificate; Cloud Run's own domain mapping is
still a preview. GitHub Pages cannot forward requests. A `.pp.ua` domain is free for
private persons.

Consequence:
Hosting forwards only the cookie named `__session` to Cloud Run, so the API's session
cookie must use that name, and an API request may take at most 60 seconds. Data saved
only in a browser stays with the old GitHub Pages address and must be imported there
before that address is retired. Hosting answers every path that is not a file with
`index.html`, so the app uses plain paths such as `/tasks` instead of hash URLs.

---

## ADR-009 — Accounts in Laravel use a session cookie and their own endpoints

The Laravel API signs people in with an ordinary Laravel session in the cookie
`__session`, protected against cross-site requests by Laravel. Registration, sign-in,
sign-out, and email confirmation are four small endpoints in `backend/`, without
Sanctum or Fortify.

Reason:
The app and the API share one origin (ADR-008), so a first-party session cookie that
JavaScript cannot read is enough; Sanctum exists to share sessions across subdomains.
Fortify signs an account in right after registration, and its confirmation link works
only for a signed-in account. Supabase, which the app keeps behaving like, signs in
only after confirmation, and its link itself signs in.

Consequence:
Firebase Hosting forwards only the cookie `__session`, so the session cookie must keep
that name. Sessions last 30 days after the last request. A new confirmation link is
sent when an unconfirmed account tries to sign in, because the app has no other way to
request one. A build with `VITE_API_URL` uses Laravel for accounts and data.

A forgotten password is reset with two more endpoints and Laravel's password broker. The
emailed link opens the app with the token in the address, which the app removes at once
and sends back with the new password. A reset signs the account out of every other
session, since the old password may be known to someone else, and confirms the email,
since the link proves it.

---

## ADR-010 — The app's API types are generated from the API's OpenAPI description

Scramble describes the Laravel API in `backend/openapi.json`, from its routes, Form
Requests, and Resources. `openapi-typescript` turns that file into `src/types/api.ts`,
which the app's Laravel services use for answers and request bodies.

Reason:
Both sides change together in one repository. A field renamed or made nullable in the
API then fails type checking in the app instead of at runtime. Scramble needs no
annotations: it reads the code the API already has.

Consequence:
Both files are committed. CI checks that `openapi.json` matches the API and that
`src/types/api.ts` matches `openapi.json`. openapi-typescript runs through `npx` at a
fixed version, because its current release declares support only for TypeScript 5 and
the app uses TypeScript 6; that keeps it out of the app's dependencies. Scramble is a
development dependency and does not ship in the production image.

---

## ADR-011 — The API sends email from its own Gmail account

The production API sends confirmation emails from a Gmail account made for the app,
over SMTP with an app password and Laravel's built-in mailer.

Reason:
Transactional email services want a domain they can trust, and the app's free domain
does not qualify: Resend refuses free public domains such as `pp.ua`. Gmail needs no
DNS records, costs nothing, and covers the app's mail, about 500 emails a day. SMTP
needs no extra PHP package.

Consequence:
Emails come from an `@gmail.com` address, not from `notivo.pp.ua`. The address is the
repository variable `MAIL_ADDRESS` and the app password is the secret
`api-mail-password` (docs/backend-deploy.md). Mail stops if Google locks the account
or ends app passwords; changing the `MAIL_*` settings of the deploy moves it to another
SMTP service, such as Resend once the app has a paid domain. Mail is sent while the
request waits, about a second, because Cloud Run runs no queue worker. Locally, Mailpit
receives the mail.

---

## ADR-012 — Supabase is removed; end-to-end tests run against the real API

The app talks only to the Laravel API. Supabase's client, its services, the SQL in
`supabase/`, and its environment variables are gone, and so is the import of tasks saved
in the browser by the version without accounts, which the API never offered.

End-to-end tests run against the API, PostgreSQL, and Mailpit in Docker, locally and in
CI. What the API does not produce by itself, failed and slow saves and tasks with older
creation dates, comes from Playwright changing its answers: the `faults` fixture in
`e2e/fixtures/api.ts` and a route in the sorting test. There is no mock of the whole API.

Reason:
Production has run on the Laravel API since 2026-12-09, and its logs showed no errors
for users. A second backend in the code, and a mock that imitated it, tested something
production no longer used.

Consequence:
A repository variable no longer switches the app back to Supabase, and the Supabase
project can be deleted. Every end-to-end run needs the Docker stack.
`php artisan supabase:import` stays in `backend/` as the record of how the data moved; it
needs a Supabase database to run.
