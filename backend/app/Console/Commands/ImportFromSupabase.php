<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Actions\Import\ImportSupabaseData;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use RuntimeException;

#[Signature('supabase:import {--dry-run : Only count what would be copied}')]
#[Description('Copy accounts, tasks, and notes from Supabase (SUPABASE_DB_URL) into this database')]
final class ImportFromSupabase extends Command
{
    public function handle(ImportSupabaseData $import): int
    {
        if (blank(config('database.connections.supabase.url')) && blank(config('database.connections.supabase.host'))) {
            $this->error('Set SUPABASE_DB_URL to the connection string of the Supabase database; see docs/data-migration.md.');

            return self::FAILURE;
        }
        $supabase = DB::connection('supabase');

        $counts = $import->count($supabase);
        $accounts = $import->accountNotes($supabase);
        if ($this->option('dry-run')) {
            $this->table(['Table', 'Rows in Supabase'], array_map(null, array_keys($counts), array_values($counts)));
            $this->line("Accounts without a password: {$accounts['withoutPassword']}. Not confirmed: {$accounts['unconfirmed']}.");
            $this->info('Dry run: nothing was written.');

            return self::SUCCESS;
        }

        try {
            $copied = $import->import($supabase);
        } catch (RuntimeException|QueryException $exception) {
            // The transaction was rolled back: this database is as empty as before.
            $this->error($exception->getMessage());

            return self::FAILURE;
        }

        $this->table(
            ['Table', 'Rows in Supabase', 'Rows copied'],
            array_map(fn (string $table): array => [$table, $counts[$table], $copied[$table]], ImportSupabaseData::TABLES),
        );
        if ($accounts['withoutPassword'] > 0) {
            $this->warn("{$accounts['withoutPassword']} accounts had no password and cannot sign in until they reset it.");
        }
        $this->info('Imported. People sign in again with their Supabase email and password.');

        return self::SUCCESS;
    }
}
