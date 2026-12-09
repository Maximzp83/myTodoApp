<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            // UUIDs keep the ids of the accounts imported from Supabase.
            $table->uuid('id')->primary();
            $table->string('email')->unique();
            $table->timestampTz('email_verified_at')->nullable();
            $table->string('password');
            $table->timestampsTz();
        });

        // Emails are stored in lower case, so the unique index is case-insensitive.
        DB::statement('alter table users add constraint users_email_lower_case check (email = lower(email))');
    }

    public function down(): void
    {
        Schema::dropIfExists('users');
    }
};
