<?php

declare(strict_types=1);

use Illuminate\Support\Facades\DB;

it('reports that the API and its database are available', function () {
    $this->getJson('/api/health')
        ->assertOk()
        ->assertExactJson(['status' => 'ok', 'database' => 'ok']);
});

it('reports an unavailable database without its details', function () {
    // Nothing listens on port 1, so the connection is refused at once.
    config(['database.connections.pgsql.port' => 1]);
    DB::purge('pgsql');

    $this->getJson('/api/health')
        ->assertStatus(503)
        ->assertExactJson(['status' => 'error', 'database' => 'unavailable']);
});
