# vue.ts.todo.pet

Notivo: notes and tasks, at https://notivo.pp.ua.

## Accounts and storage

Accounts, categories, tasks, note tabs, and notes live in the Laravel API in `backend/`,
on PostgreSQL. Each account sees only its own records. Sign in to the same account on
another device to load the same data. Click **Refresh** or reload the page to fetch
changes made on another device; returning focus to the window does not refresh data.

Registration sends a confirmation link by email, and an account signs in once it is
confirmed. A forgotten password is reset from an emailed link. The browser keeps only the
session cookie, the theme, and view preferences.

### Run locally

The API runs in Docker, without PHP on the host:

```sh
cd backend
docker compose up -d --build
docker compose exec app composer setup
curl http://localhost:8000/api/health
```

Then create `.env.local` from `.env.example` (`VITE_API_URL=/api`) and run `npm ci` and
`npm run dev` (Node 24). The dev server forwards `/api` to the API on port 8000, and
Mailpit at http://localhost:8025 shows the emails the API sends. Without `VITE_API_URL`,
the app shows an unavailable-services message and disables sign-in.

`backend/AGENTS.md` describes the API's commands and rules.

### Category editing and deletion

Hover over a custom category tab and click its pencil button to reveal **Edit category**
and **Delete category**. The pencil also appears on keyboard focus and stays visible on
touchscreens. Clicking it again or pressing Escape closes the actions; switching tabs
also closes them.
Renaming keeps its tasks and rejects duplicate names. Deletion requires confirmation;
tasks retain their completion, priority, and owner and move to **Uncategorized**.

### Note order

Notes in a tab can be reordered by dragging their handle or with the Move up and Move down
buttons that appear on keyboard focus.

### Deploy

The app is served at `https://notivo.pp.ua` by Firebase Hosting, which forwards
`/api/**` to the Laravel API on Google Cloud Run; its database is on Neon. Set up the
Google Cloud project as described in `docs/backend-deploy.md` and `docs/hosting.md`, then:

1. In the repository, open **Settings → Secrets and variables → Actions → Variables**.
   Set `VITE_API_URL` to `/api`.
2. Push to `main` or manually run **Deploy Todo app** in Actions.
   The workflow installs dependencies, runs `npm run verify`, and deploys `dist`.
   Changes in `backend/` also run the **Backend** workflow, which tests and deploys the API.

Changing `VITE_API_URL` requires a new deployment because Vite embeds it in the build.

The app used to live at `https://maximzp83.github.io/myTodoApp/`. GitHub Pages now
publishes only `pages-redirect/`, a page that forwards there to `notivo.pp.ua`.

### API types

The app's types for the API, `src/types/api.ts`, are generated from
`backend/openapi.json`. After changing an endpoint, run
`docker compose -f backend/compose.yaml exec app composer api:export` and then
`npm run api:types`; `npm run verify` and the backend CI fail while either file is out
of date.

### Data from Supabase

Until December 2026 the app ran on Supabase. `php artisan supabase:import` copied its
accounts and data into the API's database; `docs/data-migration.md` describes it.

### Verification

`npm run verify` checks TypeScript, lint, formatting, unit tests, and the build.

`npm run verify:e2e` runs the end-to-end tests in Google Chrome against the API in
Docker; start it first, as in **Run locally**. Each test registers its own confirmed
account, and the `stored` fixture reads saved data back from the API. Failed and slow
saves, which the API does not produce by itself, come from the `faults` fixture in
`e2e/fixtures/api.ts`: it answers writes with a server error or holds them. CI runs the
same tests in `e2e-laravel.yml`. Add `--project=firefox` or `--project=webkit` to
`npm run test:e2e` for the other browsers.

The API's own tests are described in `backend/AGENTS.md`.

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

# Start the API first: see Run locally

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
