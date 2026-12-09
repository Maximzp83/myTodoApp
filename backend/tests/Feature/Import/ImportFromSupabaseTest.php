<?php

declare(strict_types=1);

use App\Models\User;
use Illuminate\Database\Connection;
use Illuminate\Support\Facades\DB;

/*
 * The Supabase side is a separate database, todo_supabase_test, with the tables of the
 * Supabase project that the import reads: auth.users and the app's tables in public.
 */
const SOURCE_DATABASE = 'todo_supabase_test';
const ALICE = '00000000-0000-4000-8000-00000000000a';
const BOB = '00000000-0000-4000-8000-00000000000b';
const GONE = '00000000-0000-4000-8000-00000000000c';

function supabase(): Connection
{
    return DB::connection('supabase');
}

beforeEach(function () {
    $base = config('database.connections.pgsql');
    // A connection outside the test's transaction can create the database once.
    config(['database.connections.maintenance' => $base]);
    if (DB::connection('maintenance')->select('select 1 from pg_database where datname = ?', [SOURCE_DATABASE]) === []) {
        DB::connection('maintenance')->statement('create database '.SOURCE_DATABASE);
    }
    config(['database.connections.supabase' => [...$base, 'url' => null, 'database' => SOURCE_DATABASE]]);
    DB::purge('supabase');

    supabase()->unprepared(<<<'SQL'
        drop schema if exists auth cascade;
        drop table if exists public.notes, public.note_tabs, public.todos, public.categories;
        create schema auth;
        create table auth.users (
          id uuid primary key, email text, encrypted_password text, email_confirmed_at timestamptz,
          created_at timestamptz not null, updated_at timestamptz, deleted_at timestamptz
        );
        create table public.categories (id uuid primary key, user_id uuid not null, name text not null, created_at timestamptz not null);
        create table public.todos (
          id uuid primary key, user_id uuid not null, title text not null, completed boolean not null,
          created_at timestamptz not null, priority_id smallint not null, category_id uuid, note text
        );
        create table public.note_tabs (id uuid primary key, user_id uuid not null, name text not null, created_at timestamptz not null);
        create table public.notes (
          id uuid primary key, user_id uuid not null, title text not null, body text not null,
          tab_id uuid, created_at timestamptz not null, position bigint not null
        );
    SQL);

    // Supabase's bcrypt hashes start with $2a$.
    $hash = crypt('password123', '$2a$10$'.str_repeat('abcdefghijk', 2));
    supabase()->table('auth.users')->insert([
        ['id' => ALICE, 'email' => 'alice@example.com', 'encrypted_password' => $hash, 'email_confirmed_at' => '2026-09-30 10:00:00.123456+00', 'created_at' => '2026-09-30 09:00:00+00', 'updated_at' => '2026-10-01 09:00:00+00', 'deleted_at' => null],
        ['id' => BOB, 'email' => 'bob@example.com', 'encrypted_password' => $hash, 'email_confirmed_at' => null, 'created_at' => '2026-10-02 09:00:00+00', 'updated_at' => null, 'deleted_at' => null],
        ['id' => GONE, 'email' => 'gone@example.com', 'encrypted_password' => $hash, 'email_confirmed_at' => '2026-10-02 09:00:00+00', 'created_at' => '2026-10-02 09:00:00+00', 'updated_at' => null, 'deleted_at' => '2026-11-01 09:00:00+00'],
    ]);
    $this->work = '10000000-0000-4000-8000-000000000001';
    $this->ideas = '20000000-0000-4000-8000-000000000001';
    supabase()->table('public.categories')->insert([
        ['id' => $this->work, 'user_id' => ALICE, 'name' => 'Work', 'created_at' => '2026-10-01 10:00:00.5+00'],
    ]);
    supabase()->table('public.todos')->insert([
        ['id' => '30000000-0000-4000-8000-000000000001', 'user_id' => ALICE, 'title' => 'Report', 'completed' => true, 'created_at' => '2026-10-01 11:00:00.654321+00', 'priority_id' => 4, 'category_id' => $this->work, 'note' => "  Due Friday\n"],
        ['id' => '30000000-0000-4000-8000-000000000002', 'user_id' => BOB, 'title' => 'Milk', 'completed' => false, 'created_at' => '2026-10-03 11:00:00+00', 'priority_id' => 2, 'category_id' => null, 'note' => null],
        ['id' => '30000000-0000-4000-8000-000000000003', 'user_id' => GONE, 'title' => 'Of a deleted account', 'completed' => false, 'created_at' => '2026-10-03 11:00:00+00', 'priority_id' => 2, 'category_id' => null, 'note' => null],
    ]);
    supabase()->table('public.note_tabs')->insert([
        ['id' => $this->ideas, 'user_id' => ALICE, 'name' => 'Ideas', 'created_at' => '2026-10-14 10:00:00+00'],
    ]);
    supabase()->table('public.notes')->insert([
        ['id' => '40000000-0000-4000-8000-000000000001', 'user_id' => ALICE, 'title' => '', 'body' => 'Before tabs', 'tab_id' => null, 'created_at' => '2026-10-12 09:00:00+00', 'position' => 2],
        ['id' => '40000000-0000-4000-8000-000000000002', 'user_id' => ALICE, 'title' => 'Plan', 'body' => "  Hike\nCinema", 'tab_id' => $this->ideas, 'created_at' => '2026-10-14 11:00:00+00', 'position' => -1765274400123],
    ]);
});

it('copies accounts and data with their ids, times, and positions', function () {
    $this->artisan('supabase:import')->assertSuccessful();

    // Account times are kept to the second; task and note times keep microseconds.
    expect(DB::table('users')->orderBy('id')->get(['id', 'email', 'email_verified_at', 'created_at', 'updated_at'])->map(fn ($row) => (array) $row)->all())->toBe([
        ['id' => ALICE, 'email' => 'alice@example.com', 'email_verified_at' => '2026-09-30 10:00:00+00', 'created_at' => '2026-09-30 09:00:00+00', 'updated_at' => '2026-10-01 09:00:00+00'],
        ['id' => BOB, 'email' => 'bob@example.com', 'email_verified_at' => null, 'created_at' => '2026-10-02 09:00:00+00', 'updated_at' => '2026-10-02 09:00:00+00'],
    ])
        ->and((array) DB::table('todos')->where('user_id', ALICE)->sole())->toBe([
            'id' => '30000000-0000-4000-8000-000000000001', 'user_id' => ALICE, 'title' => 'Report', 'completed' => true,
            'created_at' => '2026-10-01 11:00:00.654321+00', 'priority_id' => 4, 'category_id' => $this->work, 'note' => "  Due Friday\n",
        ])
        ->and(DB::table('categories')->sole()->created_at)->toBe('2026-10-01 10:00:00.5+00')
        ->and(DB::table('note_tabs')->sole()->name)->toBe('Ideas')
        ->and(DB::table('notes')->orderBy('position')->get(['title', 'content', 'tab_id', 'position'])->map(fn ($row) => (array) $row)->all())->toBe([
            ['title' => 'Plan', 'content' => "  Hike\nCinema", 'tab_id' => $this->ideas, 'position' => -1765274400123],
            ['title' => '', 'content' => 'Before tabs', 'tab_id' => null, 'position' => 2],
        ]);
});

it('leaves out deleted accounts and their data', function () {
    $this->artisan('supabase:import')->assertSuccessful();

    expect(DB::table('users')->where('id', GONE)->exists())->toBeFalse()
        ->and(DB::table('todos')->where('user_id', GONE)->exists())->toBeFalse();
});

it('lets an account sign in with its Supabase password and see its data', function () {
    $this->artisan('supabase:import')->assertSuccessful();

    $this->postJson('/api/login', ['email' => 'alice@example.com', 'password' => 'password123'])->assertOk();
    $this->getJson('/api/todos')->assertOk()->assertJsonPath('0.title', 'Report');
    $this->getJson('/api/notes')->assertOk()->assertJsonCount(2);
});

it('keeps an unconfirmed account unconfirmed', function () {
    $this->artisan('supabase:import')->assertSuccessful();

    $this->postJson('/api/login', ['email' => 'bob@example.com', 'password' => 'password123'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email' => 'Confirm your email first.']);
});

it('only counts in a dry run', function () {
    $this->artisan('supabase:import', ['--dry-run' => true])
        ->expectsTable(['Table', 'Rows in Supabase'], [
            ['users', 2], ['categories', 1], ['note_tabs', 1], ['todos', 2], ['notes', 2],
        ])
        ->expectsOutputToContain('Not confirmed: 1.')
        ->assertSuccessful();

    expect(DB::table('users')->count())->toBe(0);
});

it('writes only into an empty database', function () {
    User::factory()->create();

    $this->artisan('supabase:import')
        ->expectsOutputToContain('This database already has data in: users.')
        ->assertFailed();

    expect(DB::table('todos')->count())->toBe(0);
});

it('saves nothing when a row breaks this database\'s rules', function () {
    // Two accounts whose emails differ only in letter case: one account here.
    supabase()->table('auth.users')->where('id', BOB)->update(['email' => 'Alice@Example.com']);

    $this->artisan('supabase:import')
        ->expectsOutputToContain('users_email_unique')
        ->assertFailed();

    expect(DB::table('users')->count())->toBe(0)
        ->and(DB::table('todos')->count())->toBe(0);
});

it('only reads Supabase, in read-only transactions', function () {
    supabase()->enableQueryLog();

    $this->artisan('supabase:import')->assertSuccessful();

    $queries = array_column(supabase()->getQueryLog(), 'query');
    expect($queries)->toContain('set transaction isolation level repeatable read, read only')
        ->and(array_values(array_filter($queries, fn (string $query) => ! preg_match('/^(select|set transaction)/', $query))))->toBe([]);
});

it('asks for the connection string when it is not set', function () {
    config(['database.connections.supabase' => ['driver' => 'pgsql', 'url' => null]]);

    $this->artisan('supabase:import')
        ->expectsOutputToContain('Set SUPABASE_DB_URL')
        ->assertFailed();
});
