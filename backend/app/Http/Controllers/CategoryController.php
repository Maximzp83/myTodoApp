<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Actions\Todos\SaveCategory;
use App\Http\Requests\Todos\CategoryRequest;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

/** The routes check with CategoryPolicy that the category in the URL is the account's. */
final class CategoryController
{
    public function index(#[CurrentUser] User $user): AnonymousResourceCollection
    {
        return CategoryResource::collection($user->categories()->orderBy('created_at')->orderBy('id')->get());
    }

    public function store(CategoryRequest $request, #[CurrentUser] User $user, SaveCategory $save): JsonResponse
    {
        $category = $save($user, $request->name());

        return (new CategoryResource($category))->response()->setStatusCode(201);
    }

    public function update(CategoryRequest $request, Category $category, #[CurrentUser] User $user, SaveCategory $save): CategoryResource
    {
        return new CategoryResource($save($user, $request->name(), $category));
    }

    /** Its tasks stay, without a category: the database clears their category_id. */
    public function destroy(Category $category): Response
    {
        $category->delete();

        return response()->noContent();
    }
}
