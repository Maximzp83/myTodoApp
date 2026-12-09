<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * The same tables and rules as in Supabase (supabase/migrations), so the data moves
 * over unchanged. Times keep microseconds: tasks are sorted by creation time.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->text('name');
            $table->timestampTz('created_at', 6)->useCurrent();
            // The target of the composite foreign key from todos below.
            $table->unique(['id', 'user_id']);
        });
        DB::statement('alter table categories add constraint categories_name_check
            check (name = btrim(name) and char_length(name) between 1 and 50)');
        DB::statement('create unique index categories_owner_name on categories (user_id, lower(name))');

        Schema::create('todos', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->text('title');
            $table->boolean('completed')->default(false);
            $table->timestampTz('created_at', 6)->useCurrent();
            $table->smallInteger('priority_id')->default(2);
            $table->uuid('category_id')->nullable();
            $table->text('note')->nullable();
            $table->index(['user_id', 'created_at', 'id']);
            $table->index(['user_id', 'category_id']);
        });
        DB::statement('alter table todos
            add constraint todos_title_check check (title = btrim(title) and char_length(title) between 1 and 120),
            add constraint todos_priority_check check (priority_id between 1 and 4),
            add constraint todos_note_check check (note is null or char_length(note) between 1 and 2000)');
        // A task can only be in a category of its own account. Deleting the category
        // clears only category_id (PostgreSQL 15+), so the task keeps its owner.
        DB::statement('alter table todos add constraint todos_category_owner
            foreign key (category_id, user_id) references categories (id, user_id)
            on delete set null (category_id)');
    }

    public function down(): void
    {
        Schema::dropIfExists('todos');
        Schema::dropIfExists('categories');
    }
};
