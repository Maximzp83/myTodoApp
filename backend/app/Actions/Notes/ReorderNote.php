<?php

declare(strict_types=1);

namespace App\Actions\Notes;

use App\Models\Note;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Places a note right after another note of the same account (first when $afterId is
 * null) and renumbers the account's notes 1, 2, 3… from their current order. The app
 * sends only this intent, so an outdated list on another device cannot undo moves it
 * has not seen. The same logic as reorder_note in Supabase; see ADR-006.
 */
final class ReorderNote
{
    /**
     * @return Collection<int, Note> every note of the account, with its id and position
     *
     * @throws ValidationException when the other note is gone or not the account's
     */
    public function __invoke(User $user, Note $note, ?string $afterId): Collection
    {
        return DB::transaction(function () use ($user, $note, $afterId): Collection {
            // Moves within one account run one at a time, so renumbering cannot interleave.
            DB::select("select pg_advisory_xact_lock(hashtextextended('reorder_note:' || ?, 0))", [$user->id]);

            if (! $user->notes()->whereKey($note->id)->exists()) {
                throw new NotFoundHttpException('The note is no longer available.');
            }
            if ($afterId !== null && ($afterId === $note->id || ! $user->notes()->whereKey($afterId)->exists())) {
                throw ValidationException::withMessages(['afterId' => 'Your notes changed. Refresh and try again.']);
            }

            // PostgreSQL: the other notes keep their order (position, then newest first)
            // and make room after the anchor; only changed positions are written.
            DB::update(
                'update notes as n
                set position = wanted.place
                from (
                    with others as (
                        select o.id,
                            row_number() over (order by o.position, o.created_at desc, o.id desc) as place
                        from notes as o
                        where o.user_id = ?::uuid and o.id <> ?::uuid
                    ),
                    anchor as (
                        select coalesce((select o.place from others as o where o.id = ?::uuid), 0) as place
                    )
                    select o.id, case when o.place > a.place then o.place + 1 else o.place end as place
                    from others as o cross join anchor as a
                    union all
                    select ?::uuid, a.place + 1 from anchor as a
                ) as wanted
                where n.id = wanted.id and n.user_id = ?::uuid and n.position <> wanted.place',
                [$user->id, $note->id, $afterId, $note->id, $user->id],
            );

            return $user->notes()->get(['id', 'position']);
        });
    }
}
