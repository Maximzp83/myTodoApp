<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Query\Expression;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * The same tables and rules as in Supabase (supabase/migrations), except that the
 * note's text is called `content` here, as in the app; Supabase calls it `body`.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('note_tabs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->text('name');
            $table->timestampTz('created_at', 6)->useCurrent();
            // The target of the composite foreign key from notes below.
            $table->unique(['id', 'user_id']);
            $table->index(['user_id', 'created_at', 'id']);
        });
        DB::statement('alter table note_tabs add constraint note_tabs_name_check
            check (name = btrim(name) and char_length(name) between 1 and 50)');
        DB::statement('create unique index note_tabs_owner_name on note_tabs (user_id, lower(name))');

        Schema::create('notes', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            // Null is the built-in General tab.
            $table->uuid('tab_id')->nullable();
            $table->text('title')->default('');
            $table->text('content')->default('');
            $table->timestampTz('created_at', 6)->useCurrent();
            // The account's order of notes: a smaller position comes first. A new note
            // gets a position before all existing ones (minus the time in milliseconds),
            // so it appears at the top of its tab.
            $table->bigInteger('position')
                ->default(new Expression('(-(extract(epoch from clock_timestamp()) * 1000))::bigint'));
            $table->index(['user_id', 'created_at', 'id']);
            $table->index(['user_id', 'tab_id']);
        });
        DB::statement('alter table notes
            add constraint notes_title_check check (title = btrim(title) and char_length(title) <= 120),
            add constraint notes_content_check check (char_length(content) <= 10000)');
        // A note can only be in a tab of its own account. Deleting the tab moves its notes
        // to General: only tab_id becomes null (PostgreSQL 15+).
        DB::statement('alter table notes add constraint notes_tab_owner
            foreign key (tab_id, user_id) references note_tabs (id, user_id)
            on delete set null (tab_id)');
    }

    public function down(): void
    {
        Schema::dropIfExists('notes');
        Schema::dropIfExists('note_tabs');
    }
};
