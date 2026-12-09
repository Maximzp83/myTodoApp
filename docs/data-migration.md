# Moving the data from Supabase

`php artisan supabase:import` copies the Supabase project's accounts, categories, tasks,
note tabs, and notes into the Laravel API's database:

- ids, creation times, and note positions stay the same, so links between records and
  the order of notes survive;
- a confirmed email stays confirmed; an unconfirmed account gets a new link when it
  signs in;
- passwords keep working: Supabase's bcrypt hashes start with `$2a$`, which PHP does not
  recognize, so the import writes the same hash with the prefix `$2y$`;
- deleted accounts and accounts without an email are left out, with their data;
- tasks saved in a browser by the version without accounts are not imported.

It reads Supabase in one read-only snapshot and writes in one transaction, only into an
empty database, and checks the number of rows per table before it commits. A failed
import leaves the database empty. `--dry-run` only counts.

People sign in again after the switch: Supabase sessions do not move.

## The connection string

The import reads the Supabase database directly. Its connection string contains the
database password, so it never goes into the repository, a chat, or a shared terminal.

1. In the Supabase dashboard, open **Connect** and copy the **Session pooler** string:
   `postgresql://postgres.<project>:[YOUR-PASSWORD]@aws-0-<region>.pooler.supabase.com:5432/postgres`.
   The session pooler works over IPv4; the direct connection needs IPv6.
2. If you do not know the database password, set a new one in **Project Settings →
   Database**. The app uses API keys, not this password, so nothing else changes.

In your own terminal, keep it in a variable that is neither shown nor saved in the shell
history:

```sh
read -rs SUPABASE_DB_URL   # paste the string with the password, then press Enter
export SUPABASE_DB_URL
```

`docker compose exec -e SUPABASE_DB_URL` passes it to the command without putting it on
the command line. Run `unset SUPABASE_DB_URL` when you are done.

## Rehearsal on the local stack

The local database must be empty, so the rehearsal clears it first. It holds only what
you or the end-to-end tests created locally.

```sh
cd backend
docker compose exec -e SUPABASE_DB_URL app php artisan supabase:import --dry-run
docker compose exec app php artisan migrate:fresh --force
docker compose exec -e SUPABASE_DB_URL app php artisan supabase:import
unset SUPABASE_DB_URL
```

Then start the app on Laravel with `VITE_API_URL=/api npm run dev` in the repository
root, sign in with your Supabase email and password, and check your tasks, categories,
tabs, notes, and their order.

## Switching production

The production database must be empty: it receives the import before the app
switches, so nothing is written to it in between.

1. Stop using the app everywhere, phone included, until the switch is done. Changes
   made in Supabase after the import do not move.
2. Run the import with `DB_URL` set to the production connection string (the secret
   `api-db-url`) and `SUPABASE_DB_URL` as above, from the local stack:
   `docker compose exec -e DB_URL -e SUPABASE_DB_URL app php artisan supabase:import`.
3. Set the repository variable `VITE_API_URL` to `/api` and run **Actions → Deploy Todo
   app → Run workflow** on `main`.
4. Open the app, sign in again with the same email and password, and check the data.
   Register a second account to check that confirmation emails arrive.

To switch back, delete the variable `VITE_API_URL` and run the deploy again. The app
then shows the Supabase data again; what was saved through Laravel in the meantime
stays only in the Laravel database.
