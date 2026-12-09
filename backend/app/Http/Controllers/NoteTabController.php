<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Actions\Notes\SaveNoteTab;
use App\Http\Requests\Notes\NoteTabRequest;
use App\Http\Resources\NoteTabResource;
use App\Models\NoteTab;
use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

/** The routes check with NoteTabPolicy that the tab in the URL is the account's. */
final class NoteTabController
{
    public function index(#[CurrentUser] User $user): AnonymousResourceCollection
    {
        return NoteTabResource::collection($user->noteTabs()->orderBy('created_at')->orderBy('id')->get());
    }

    public function store(NoteTabRequest $request, #[CurrentUser] User $user, SaveNoteTab $save): JsonResponse
    {
        return (new NoteTabResource($save($user, $request->name())))->response()->setStatusCode(201);
    }

    public function update(NoteTabRequest $request, NoteTab $noteTab, #[CurrentUser] User $user, SaveNoteTab $save): NoteTabResource
    {
        return new NoteTabResource($save($user, $request->name(), $noteTab));
    }

    /** Its notes move to General: the database clears their tab_id. */
    public function destroy(NoteTab $noteTab): Response
    {
        $noteTab->delete();

        return response()->noContent();
    }
}
