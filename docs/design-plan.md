# Redesign plan

Status: steps 1–4 done; steps 5–6 not started. Written 2026-12-10 from a review of the
running app (mocked backend, light and dark theme, 1440 px desktop and 390 px phone).

The goal is to make Notivo look and work like an everyday tool rather than a landing
page: content first, one consistent set of controls, a dark theme that matches the
light one, and a phone layout that does not bury the list under forms.

## Findings

1. **Landing-page shell.** Everything sits in one floating card on a gradient
   background. A large "Notivo" heading and the tagline "A simple place to capture tasks
   and keep moving." take about 200 px on every screen, although Notes is now the start
   page. On a phone the first task appears after roughly 1100 px of scrolling.
2. **Inverted order.** Top to bottom: header, section links, account row (email,
   Refresh, Sign out), the "New tab" / "New category" form, the tabs, and only then the
   notes or tasks. Creating a tab is rare but has the most prominent place.
3. **No button system.** Each button is styled on its own:
   - in the note dialog `Cancel` is filled indigo and looks primary, while `Save`
     looks disabled;
   - disabled `Add Todo` and `Create tab` are the brightest elements in the dark theme;
   - `Refresh` is a link, `Sign out` a tinted pill, `Delete` a red pill.
4. **Tabs read as disabled buttons.** Inactive tabs (General, Uncategorized, Work) have
   grey fills, the selected state is weak, and widths vary. On a phone the tab row is cut
   off ("Work" half visible, "Personal" hidden) with no hint that it scrolls.
5. **Noisy task rows.** Every row always shows a category `<select>` and a red `Delete`.
   Filters are three groups of buttons plus a sort select; on a phone they take half a
   screen. In the add form the selects have labels and the text input does not, so the
   row does not line up.
6. **Notes show only titles.** No preview of the content; every row repeats an absolute
   date such as "Dec 10, 2026". The editor dialog stretches to about 1300 px on desktop,
   with long lines and empty space below the textarea.
7. **Stylesheet.** `src/assets/main.css` (about 1200 lines) has no custom properties:
   about 186 hard-coded colors and 60 separate `[data-theme='dark']` overrides, which is
   why the dark theme drifts. `Inter` is named in `font-family` but never loaded, so the
   system font is used. The theme ignores `prefers-color-scheme`.

## Target layout

App layout instead of a card: a top bar, then content immediately.

Desktop, Notes, list view (the default):

```
┌──────────────────────────────────────────────────────────────────┐
│ ◆ Notivo      [ Notes | Tasks ]                       ☾   (M) ▾  │
├───────────────┬──────────────────────────────────────────────────┤
│ General    12 │  Ideas         [☰ List | ▦ Cards]  [+ New note]  │
│ Ideas       3 │  ⠿ App ideas                               today │
│ Recipes     5 │    Weekly review screen. Markdown in notes…      │
│               │  ⠿ Book recommendations               2 days ago │
│ + New tab     │    Atomic Habits; The Pragmatic Programmer…      │
└───────────────┴──────────────────────────────────────────────────┘
```

Desktop, Notes, card view (the alternative):

```
│  Ideas                             [☰ List | ▦ Cards]  [+ New note] │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐                 │
│  │ App ideas    │ │ Book recs    │ │ Trip to Lviv │                 │
│  │ Weekly review│ │ Atomic Habits│ │ Book the     │                 │
│  │ screen. Mark…│ │ The Pragmati…│ │ train, find… │                 │
│  │ today        │ │ 2 days ago   │ │ last week    │                 │
│  └──────────────┘ └──────────────┘ └──────────────┘                 │
```

- Tabs and categories move to a sidebar with counts. "+ New tab" at the end of the list
  opens the name field inline.
- Email, Sign out and Refresh move to an account menu at the top right; the theme switch
  becomes a sun/moon icon button.
- Notes keep the list, now with a one- or two-line preview of the content and a relative
  date. A card grid is an alternative view of the same notes, chosen with a List / Cards
  switch next to "New note".
- The editor is centred, about 720 px wide, with `Save` as the primary action and
  `Cancel` as secondary.

Desktop, Tasks:

```
│  [ + Add a task…                    ⚑ Normal ▾ ]   Enter adds it    │
│  All · Active · Completed      Priority ▾   Sort ▾     3 left       │
│  ☐ Call the dentist                  ● Normal   Personal      ⋯     │
│  ☐ Review the pull request           ● High     Work          ⋯     │
```

- One-line quick add; priority (and category, when "All tasks" is selected) as compact
  controls inside the row.
- Filters on one line; priority and sort as menus.
- The category is a label; changing it and deleting the task go to a "⋯" menu, also
  revealed on hover.

Phone:

- bottom navigation for Notes / Tasks;
- a floating "+" button for a new note or task;
- tabs and categories as a horizontally scrolling chip row with a fade at the edge;
- filters in a bottom sheet.

## Steps

Each step is one reviewable change that keeps `npm run verify` green.

1. **Foundation, no visible redesign yet.**
   - Design tokens as CSS custom properties: colors, spacing, radii, type scale,
     shadows. The dark theme becomes one block that redefines the tokens.
   - Default to the system theme (`prefers-color-scheme`) until the user picks one.
   - Four button variants (primary, secondary, ghost, danger) with one disabled style.
   - Fonts: either self-host Inter as a static file in `public/` or drop it from
     `font-family`. No font package.
2. **Layout.** Top bar with section links, theme icon and account menu; sidebar for
   tabs and categories; the create forms move behind "+".
3. **Notes.**
   - List rows with a content preview and relative dates; editor about 720 px wide with
     the right button emphasis.
   - Card grid as an alternative view, switched by List / Cards (two toggle buttons with
     `aria-pressed`, or a radio group). The list stays the default. The choice is
     remembered on the device through a small service like `themeStorage.ts`, never
     from a component.
   - Both views show one order of notes, and dragging reorders them in both. In the
     grid that order reads left to right, then top to bottom. `useDragReorder` only
     tracks the vertical position (`clientY`, `translateY`), so the grid needs it to
     handle both axes.
   - Both views stay a list named "Notes" for assistive technology; the e2e tests find
     it with `getByRole('list', { name: 'Notes' })`. Run the notes e2e scenarios in
     both views.
4. **Tasks.** Quick add, row actions in a "⋯" menu, compact filters.
5. **Phone.** Bottom navigation, floating "+", scrolling chips, filter sheet.
6. **Details.** Empty states with a hint and an action, icons as inline SVG, visible
   focus styles, `prefers-reduced-motion` respected.

Steps 1–5 change only the presentation. Undo after delete, or refreshing automatically
instead of the Refresh button, change behaviour: agree on them separately and cover
them with tests.

## Constraints

- Follow `AGENTS.md`: components stay presentational, no new production dependencies
  (icons as inline SVG), strict TypeScript, `npm run verify` before finishing.
- The e2e tests find controls by role and accessible name, for example `New Todo`,
  `Add Todo`, `New note`, `Save`, `Cancel`, `Sign out`, `Refresh`,
  `Enable dark theme`, `New category`, `Edit category`, `Delete category`, and tabs by
  name (`General`, `All tasks`, `Work`). Keep these names. When a control moves into a
  menu, update the tests to open the menu first rather than renaming the control.
- Controls revealed on hover must stay reachable by keyboard and visible on touch
  screens; `main.css` already does this for the category manage button and the empty
  task-note button (`(hover: none), (pointer: coarse)`).
- Check every step in both themes at 1440 px and 390 px.

## Reproducing the screenshots

The review used a throwaway Playwright spec outside the repository that imports `test`
and `login` from `e2e/fixtures/cloud.ts`, so the API is mocked and no real account is
needed. It started Vite with the same environment as `playwright.config.ts`, signed in,
created a few categories, tasks, tabs and notes through the UI, and saved full-page
screenshots. Playwright's own browsers were not installed on this machine, so the spec
ran with `channel: 'chrome'` (the installed Google Chrome); `npx playwright install`
works as well.

## Open questions

1. Start with a clickable mockup, or go straight to step 1 in code?
2. Remember the List / Cards choice per device (as above) or per account through the
   API, so it follows the user to other devices? Step 3 remembers it per device;
   moving it to the account later changes only `noteViewStorage.ts` and `useNoteView`.
3. Self-hosted Inter or the system font? Step 1 dropped Inter and uses the system font;
   self-hosting Inter later only changes `--font-sans`.
