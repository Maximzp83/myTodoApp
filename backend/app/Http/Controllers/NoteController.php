<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Actions\Notes\ReorderNote;
use App\Http\Requests\Notes\MoveNoteRequest;
use App\Http\Requests\Notes\NoteRequest;
use App\Http\Resources\NotePositionResource;
use App\Http\Resources\NoteResource;
use App\Models\Note;
use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

/** The routes check with NotePolicy that the note in the URL is the account's. */
final class NoteController
{
    public function index(#[CurrentUser] User $user): AnonymousResourceCollection
    {
        return NoteResource::collection(
            $user->notes()->orderByDesc('created_at')->orderByDesc('id')->get(),
        );
    }

    public function store(NoteRequest $request, #[CurrentUser] User $user): JsonResponse
    {
        $note = $user->notes()->create($request->attributesForNote());

        // Read back the position the database gave the new note.
        return (new NoteResource($note->refresh()))->response()->setStatusCode(201);
    }

    public function update(NoteRequest $request, Note $note): NoteResource
    {
        $note->update($request->attributesForNote());

        return new NoteResource($note);
    }

    public function destroy(Note $note): Response
    {
        $note->delete();

        return response()->noContent();
    }

    /** Answers with the new position of every note of the account. */
    public function move(MoveNoteRequest $request, Note $note, #[CurrentUser] User $user, ReorderNote $reorder): AnonymousResourceCollection
    {
        return NotePositionResource::collection($reorder($user, $note, $request->afterId()));
    }
}
