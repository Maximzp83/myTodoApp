<?php

declare(strict_types=1);

namespace App\Actions\Import;

use Closure;
use Illuminate\Database\Connection;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Copies the accounts and data of the Supabase project into this API's database, with
 * their ids, times, and note positions. Supabase is read in one read-only snapshot;
 * this database is written in one transaction, so a failed import leaves it empty.
 */
final class ImportSupabaseData
{
    /** Tables of this database, in the order the import fills them. */
    public const array TABLES = ['users', 'categories', 'note_tabs', 'todos', 'notes'];

    private const int CHUNK = 500;

    /** @return array<string, int> how many rows each table would get */
    public function count(Connection $supabase): array
    {
        return $this->readOnly($supabase, fn (): array => array_combine(
            self::TABLES,
            array_map(fn (string $table): int => $this->source($supabase, $table)->count(), self::TABLES),
        ));
    }

    /**
     * Accounts that cannot sign in with a password after the import: without a
     * password at all (invited, never finished), or not confirmed yet.
     *
     * @return array{withoutPassword: int, unconfirmed: int}
     */
    public function accountNotes(Connection $supabase): array
    {
        return $this->readOnly($supabase, fn (): array => [
            'withoutPassword' => $this->source($supabase, 'users')
                ->where(fn (Builder $query) => $query->whereNull('encrypted_password')->orWhere('encrypted_password', ''))
                ->count(),
            'unconfirmed' => $this->source($supabase, 'users')->whereNull('email_confirmed_at')->count(),
        ]);
    }

    /**
     * @return array<string, int> rows copied per table
     *
     * @throws RuntimeException when this database already has data, or the copy is incomplete
     */
    public function import(Connection $supabase): array
    {
        $filled = array_values(array_filter(self::TABLES, fn (string $table): bool => DB::table($table)->exists()));
        if ($filled !== []) {
            throw new RuntimeException('This database already has data in: '.implode(', ', $filled).'. The import writes only into an empty database.');
        }

        return $this->readOnly($supabase, fn (): array => DB::transaction(function () use ($supabase): array {
            $copied = [];
            foreach (self::TABLES as $table) {
                $expected = $this->source($supabase, $table)->count();
                $this->source($supabase, $table)->orderBy('id')->chunk(self::CHUNK, function ($rows) use ($table): void {
                    DB::table($table)->insert($rows->map(fn (object $row): array => $this->target($table, get_object_vars($row)))->all());
                });
                $copied[$table] = DB::table($table)->count();
                if ($copied[$table] !== $expected) {
                    throw new RuntimeException("Copied {$copied[$table]} of {$expected} rows into {$table}; nothing was saved.");
                }
            }

            return $copied;
        }));
    }

    /**
     * Runs the reads in one read-only transaction: the import never writes to Supabase,
     * and every table is read at the same moment.
     *
     * @template T
     *
     * @param  Closure(): T  $read
     * @return T
     */
    private function readOnly(Connection $supabase, Closure $read): mixed
    {
        return $supabase->transaction(function () use ($supabase, $read): mixed {
            $supabase->statement('set transaction isolation level repeatable read, read only');

            return $read();
        });
    }

    /** The Supabase rows for one of this database's tables, with its column names. */
    private function source(Connection $supabase, string $table): Builder
    {
        // Accounts that can sign in by email: not deleted, with an email address.
        $accounts = fn (Builder $query) => $query->select('id')->from('auth.users')
            ->whereNull('deleted_at')->whereNotNull('email');

        return match ($table) {
            'users' => $supabase->table('auth.users')
                ->select(['id', 'email', 'encrypted_password', 'email_confirmed_at', 'created_at', 'updated_at'])
                ->whereNull('deleted_at')->whereNotNull('email'),
            'categories' => $supabase->table('public.categories')
                ->select(['id', 'user_id', 'name', 'created_at'])->whereIn('user_id', $accounts),
            'note_tabs' => $supabase->table('public.note_tabs')
                ->select(['id', 'user_id', 'name', 'created_at'])->whereIn('user_id', $accounts),
            'todos' => $supabase->table('public.todos')
                ->select(['id', 'user_id', 'title', 'completed', 'created_at', 'priority_id', 'category_id', 'note'])
                ->whereIn('user_id', $accounts),
            // Supabase calls the note's text body; here it is content, as in the app.
            'notes' => $supabase->table('public.notes')
                ->select(['id', 'user_id', 'tab_id', 'title', 'body as content', 'created_at', 'position'])
                ->whereIn('user_id', $accounts),
            default => throw new RuntimeException("Unknown table {$table}."),
        };
    }

    /**
     * A Supabase row as a row of this database's table.
     *
     * @param  array<mixed>  $row
     * @return array<mixed>
     */
    private function target(string $table, array $row): array
    {
        if ($table !== 'users') {
            return $row;
        }
        $email = $row['email'];
        if (! is_string($email)) {
            throw new RuntimeException('An account without an email cannot be imported.');
        }

        return [
            'id' => $row['id'],
            'email' => Str::lower($email),
            'password' => $this->passwordHash($row['encrypted_password']),
            'email_verified_at' => $row['email_confirmed_at'],
            'created_at' => $row['created_at'],
            'updated_at' => $row['updated_at'] ?? $row['created_at'],
        ];
    }

    /**
     * Supabase stores bcrypt hashes with the prefix $2a$ (or $2b$). PHP recognizes bcrypt
     * only as $2y$; the algorithm is the same, so only the prefix changes. An account
     * without a password gets one nobody knows.
     */
    private function passwordHash(mixed $hash): string
    {
        if (! is_string($hash) || $hash === '') {
            return Hash::make(Str::random(64));
        }

        return preg_replace('/^\$2[ab]\$/', '\$2y\$', $hash) ?? $hash;
    }
}
