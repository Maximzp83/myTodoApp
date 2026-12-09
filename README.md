# vue.ts.todo.pet

## Accounts and cloud storage

The app uses Supabase Auth (email/password) and PostgreSQL for tasks and categories.
Each account owns its records; database row-level security enforces this ownership.
Open the same website and sign in to the same account on another device to load the
same data. Click **Refresh** or reload the page to fetch changes made on another
device. Returning focus to the window does not refresh data. This version does not
use live Realtime subscriptions.

### Create the Supabase project

1. Create a project at [Supabase](https://supabase.com/dashboard).
2. In **SQL Editor**, run `supabase/migrations/202609290001_accounts_and_todos.sql`
   once against the new project. It creates both tables, owner-only access policies,
   and the atomic browser-data import function.
   Then run `supabase/migrations/202609290002_category_deletion.sql` to preserve
   tasks when a category is deleted.
3. Enable email/password signups and email confirmation in the Auth configuration.
   Configure the password minimum to at least 8 characters. For reliable public
   registration, [configure your own SMTP provider](https://supabase.com/docs/guides/auth/auth-smtp); the default email service is
   intended for testing and restricts recipients and sending rates.
4. In **Authentication → URL Configuration**, set Site URL to
   `https://notivo.pp.ua/`. Add that URL and `http://localhost:5173/` to the allowed
   redirect URLs. Email confirmation links return users to the app at its configured
   base path.
5. From the **Connect** panel, copy the Project URL and **Publishable key**.
   Use these public client values only. Never use a secret key, `service_role` key,
   or a database password in a Vite environment variable or frontend source.

See the official [Vue quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/vue),
[Auth documentation](https://supabase.com/docs/guides/auth), and
[row-level security guide](https://supabase.com/docs/guides/database/postgres/row-level-security).

### Run locally

Create `.env.local` using the variable names in `.env.example`, with your project
URL and publishable key, then run `npm ci` and `npm run dev` (Node 24).
The `.env.local` file is ignored by Git. Without cloud configuration, the app shows
an unavailable-services message and disables sign-in; it does not fall back to
shared browser-only tasks.

Register, confirm the email, and sign in. Passwords are handled by Supabase Auth.
Only the SDK's session and the theme preference are persisted in the browser for
new accounts. Existing local Todo data is preserved. If your cloud account is
empty, an **Import browser tasks** button uploads the previous tasks and categories
from this browser after explicit confirmation by clicking it. The import is
transactional and does not delete local originals.

### Category editing and deletion

Hover over a custom category tab and click its pencil button to reveal **Edit category**
and **Delete category**. The pencil also appears on keyboard focus and stays visible on
touchscreens. Clicking it again or pressing Escape closes the actions; switching tabs
also closes them.
Renaming keeps its tasks and rejects duplicate names. Deletion requires confirmation;
tasks retain their completion, priority, and owner and move to **Uncategorized**.

For an existing Supabase project, run only the contents of
`supabase/migrations/202609290002_category_deletion.sql` in **SQL Editor → New query → Run**
before deploying this update. Do not rerun the initial table-creation migration.
The new migration changes the foreign key without deleting existing data.

### Note order

Notes in a tab can be reordered by dragging their handle or with the Move up and Move down
buttons that appear on keyboard focus. Before deploying this update to an existing Supabase
project, run `supabase/migrations/202611130001_note_order.sql` in **SQL Editor → New query → Run**.
Deployment starts on every push to `main`, so apply the migration before merging.
Existing notes keep their newest-first order.

### Deploy

The app is served at `https://notivo.pp.ua` by Firebase Hosting, which forwards
`/api/**` to the Laravel API. Set up the Google Cloud project as described in
`docs/backend-deploy.md` and `docs/hosting.md`, then:

1. In the repository, open **Settings → Secrets and variables → Actions → Variables**.
   Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
2. Push to `main` or manually run **Deploy Todo app** in Actions.
   The workflow installs dependencies, runs `npm run verify`, and deploys `dist`.

Changing either cloud variable requires a new deployment because Vite embeds these
public values in the build.

The app used to live at `https://maximzp83.github.io/myTodoApp/`. GitHub Pages now
publishes only `pages-redirect/`, a page that forwards there to `notivo.pp.ua`.

### Backend (in progress)

A Laravel API in `backend/` will replace Supabase (see `docs/decisions.md`, ADR-007).
It runs locally in Docker, without PHP on the host:

```sh
cd backend
docker compose up -d --build
docker compose exec app composer setup
curl http://localhost:8000/api/health
```

`backend/AGENTS.md` describes the commands and rules, and `docs/backend-deploy.md` the
Google Cloud Run and Neon setup.

The API handles everything the app stores: accounts (registration with email
confirmation, sign-in, sign-out, and password reset), categories, tasks, notes, tabs,
and the order of notes. Production uses it when the repository variable `VITE_API_URL` is `/api`; see
`docs/data-migration.md`. To try the app on Laravel locally, start the dev server
with `VITE_API_URL=/api npm run dev`; it forwards `/api` to the API on port 8000, and
Mailpit at http://localhost:8025 shows the confirmation emails. Tasks saved in the
browser by the version without accounts are not imported in that mode.

`npm run test:e2e:laravel` runs the account scenarios in `e2e/laravel` and the task,
category, and note scenarios against the running Docker stack, in Google Chrome. They
check saved data through the `stored` fixture, which reads it from the API in use.
Scenarios that need the mock API are tagged `@mock-only` and skipped there. CI runs them
in `e2e-laravel.yml`.

`php artisan supabase:import` copies the accounts and data from Supabase into the API's
database; `docs/data-migration.md` describes it and the rehearsal on the local stack.

The app's types for the API, `src/types/api.ts`, are generated from
`backend/openapi.json`. After changing an endpoint, run
`docker compose -f backend/compose.yaml exec app composer api:export` and then
`npm run api:types`; `npm run verify` and the backend CI fail while either file is out
of date.

### Verification

`npm run verify` checks TypeScript, lint, formatting, unit tests, and the build.
`npm run verify:e2e` runs Chrome tests using an intercepted test-only Supabase API.
These tests cover registration, login/logout, account isolation in the UI,
failed writes, and shared server data across separate browser contexts. They do not
prove that a remote project's schema or RLS policies have been applied.
Run `supabase/tests/ownership.sql` in the project's SQL Editor to check database
ownership policies; it uses disposable records in a transaction and rolls them back.
It also checks category rename/delete isolation, task preservation, and note reordering.
All migrations in `supabase/migrations` must be applied first. `supabase/tests/local.sql` is a separate test runner for an empty,
disposable PostgreSQL 15+ database; do not run that bootstrap in your Supabase project.
Finally check real email confirmation and the same account in two devices against
the configured project before treating deployment as complete.

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Type-Check, Compile and Minify for Production

```sh
npm run build
```

### Run Unit Tests with [Vitest](https://vitest.dev/)

```sh
npm run test:unit
```

### Run End-to-End Tests with [Playwright](https://playwright.dev)

```sh
# Install browsers for the first run
npx playwright install

# When testing on CI, must build the project first
npm run build

# Runs the end-to-end tests
npm run test:e2e
# Runs the tests only on Chromium
npm run test:e2e -- --project=chromium
# Runs the tests of a specific file
npm run test:e2e -- tests/example.spec.ts
# Runs the tests in debug mode
npm run test:e2e -- --debug
```

### Lint with [ESLint](https://eslint.org/)

```sh
npm run lint
```
