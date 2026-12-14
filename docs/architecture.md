# Architecture

UI

    ↓

Vue Components

    ↓

Pinia Store / Composables

    ↓

Services

    ↓

Browser APIs

## Components

Components are responsible for rendering and user interaction.

They should not directly access browser persistence.

## Store

The Todo Pinia store owns the Todo collection, including task notes.

The Notes Pinia store owns standalone notes and their tabs.

Both expose actions for modifying their state.

## Routing

`src/router` maps `/`, the start page, to the Notes page and `/tasks` to the task
workspace; the old `/notes` leads to `/`. Firebase
Hosting answers every path that is not a file with `index.html`, so the app uses plain
paths. Links from the time of hash URLs, such as `/#/notes` in bookmarks or from the old
GitHub Pages address, become paths when the app starts. `main.ts` lets the auth store
take the one-time values of email links out of the address before the router starts,
since the router's first navigation would write them back.

## Services

`auth.ts`, `todoApi.ts`, and `notesApi.ts` call the Laravel API through `http.ts`.
`themeStorage.ts` and `noteViewStorage.ts` keep preferences in localStorage.

## Backend

The data lives in the Laravel API in `backend/` (ADR-007, ADR-012); its rules are in
`backend/AGENTS.md` and its deployment in `backend-deploy.md`.

The API handles accounts (ADR-009), categories, tasks, notes, and tabs. It knows the
account from the session, so the services send no owner with their requests. Stores call
only `auth.ts`, `todoApi.ts`, and `notesApi.ts`. `http.ts` sends requests to the API at
`VITE_API_URL` with the session cookie and turns its errors into messages.

The API's answers and request bodies are typed by `src/types/api.ts`, generated from
the API's OpenAPI description (ADR-010).

In production the app and the API share one address: Firebase Hosting serves the app
at `https://notivo.pp.ua` and forwards `/api/**` to the API (ADR-008, `hosting.md`).

## Composables

Composable functions contain reusable reactive or derived behavior.

## Types

Shared domain types belong in src/types.

Small runtime guards that validate persisted domain values belong alongside their domain types.
