<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Actions\Todos\DeleteCompletedTodos;
use App\Http\Requests\Todos\DeleteCompletedTodosRequest;
use App\Http\Requests\Todos\StoreTodoRequest;
use App\Http\Requests\Todos\UpdateTodoRequest;
use App\Http\Resources\TodoResource;
use App\Models\Todo;
use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

/** The routes check with TodoPolicy that the task in the URL is the account's. */
final class TodoController
{
    public function index(#[CurrentUser] User $user): AnonymousResourceCollection
    {
        return TodoResource::collection($user->todos()->orderBy('created_at')->orderBy('id')->get());
    }

    public function store(StoreTodoRequest $request, #[CurrentUser] User $user): JsonResponse
    {
        $todo = $user->todos()->create($request->attributesForTodo());

        return (new TodoResource($todo))->response()->setStatusCode(201);
    }

    public function update(UpdateTodoRequest $request, Todo $todo): TodoResource
    {
        $todo->update($request->changes());

        return new TodoResource($todo);
    }

    public function destroy(Todo $todo): Response
    {
        $todo->delete();

        return response()->noContent();
    }

    /** @return JsonResponse with {"deletedIds": string[]} */
    public function destroyCompleted(DeleteCompletedTodosRequest $request, #[CurrentUser] User $user, DeleteCompletedTodos $delete): JsonResponse
    {
        return response()->json(['deletedIds' => $delete($user, $request->category())]);
    }
}
