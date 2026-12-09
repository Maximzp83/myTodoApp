# Todo Application Requirements

## Todo

A Todo has:

- id
- title
- completed state
- creation timestamp
- priority: low, normal, high, or critical
- optional note (up to 2000 characters)

Default priority:

- normal

## Create Todo

Users can create a Todo using a text input.

Rules:

- trim whitespace
- empty titles are not allowed
- maximum title length is 120 characters

## Complete Todo

Users can toggle a Todo between active and completed.

## Delete Todo

Users can permanently delete a Todo.

## Filters

Available filters:

- all
- active
- completed
- low priority
- normal priority
- high priority
- critical priority

Status and priority filters can be combined.

Default filters:

- all
- all priorities

## Sort

Tasks are sorted by creation date:

- oldest first (default), so new tasks appear at the end of the list
- newest first

The sort applies together with the filters and the selected category.
The page opens with oldest first; the choice is not remembered between visits.

Each task shows its creation date in the user's local format.

## Counter

Display the number of active Todos.

## Clear completed

Users can remove all completed Todos.

The action should not be displayed or should be disabled when there are no completed Todos.

## Persistence

Todos must persist between browser reloads using localStorage.

## Password reset

With the Laravel API, the sign-in form offers "Forgot your password?":

- The user enters an email and sees the same message whether or not an account uses it.
  An existing account gets an email with a link, at most one a minute.
- The link opens the app with a form for the new password, at least 8 characters. The
  link works once and for 60 minutes; an invalid, used, or expired link shows an error.
- Saving the new password signs this browser in, signs the account out everywhere else,
  and confirms its email.

## Task note

Each task has a note button. When a task has a note, the button is always visible;
otherwise it appears on hover or focus (and always on touch devices).

The button opens a modal dialog where the note can be read, edited, saved, or deleted.
Saving a blank note removes it.

## Notes page

The Notes page is the start page (`/`), before Tasks (`/tasks`) in the navigation. It
groups standalone notes into tabs.

### Tabs

- The built-in General tab always exists, comes first, and cannot be renamed or deleted.
- Users can create tabs with a name of up to 50 characters. Names are trimmed and unique
  regardless of letter case; "General" is reserved.
- Users can rename and delete their tabs. Deleting a tab moves its notes to General.
- The page opens on General; the active tab is not remembered between visits.
- Notes that existed before tabs were introduced appear in General, with their text as content.

### Notes

A note has a title (up to 120 characters, may be empty), content (up to 10000 characters),
and a creation date.

The active tab lists its notes in the user's order. Each item shows the title, or
"Untitled note" when the title is empty, and the creation date in the user's local format.

### Note order

- Users reorder the notes of the active tab by dragging a note by its handle with a mouse,
  touch, or pen. A line shows where the note will land; Escape cancels the drag.
- Holding a dragged note near the top or bottom edge of the window scrolls the page,
  faster closer to the edge, so a note can be moved past the visible part of a long list.
- Each note also has Move up and Move down buttons for keyboard and screen reader users.
  They are visually hidden until one of them has focus. After a move, focus stays on the
  button and the new position is announced.
- The order is saved in the account. Other open devices show it after Refresh.
- A new note appears at the top of its tab. Notes that existed before keep their
  newest-first order.
- A note moved to another tab in the dialog keeps its place in the account's order of notes,
  so it appears among that tab's notes at that place.
- If saving a move fails, the list returns to the last saved order and shows the error.

### Note dialog

- Clicking a note opens a modal dialog with its title, content, and creation date.
  The title and content are edited directly in the dialog.
- In the edit dialog, the Tab field moves the note to another tab or to General when saved.
  Notes can change tabs only there; a new note is always created in the active tab.
- "New note" opens the same dialog for a new note in the active tab. The note is stored
  only when it is saved, so cancelling leaves nothing behind.
- Save (or Ctrl/Cmd+S) stores the changes and closes the dialog. If saving fails, the dialog
  stays open with the draft and shows the error.
- Delete note asks for confirmation.
- Escape and Cancel close the dialog; with unsaved changes they ask for confirmation first.
  Closing or reloading the browser tab with unsaved changes also asks for confirmation.
- Focus stays inside the open dialog and returns to the note when it closes
  (to "New note" when the note was deleted or not created).
