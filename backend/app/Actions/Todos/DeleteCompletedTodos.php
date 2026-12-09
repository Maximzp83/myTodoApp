<?php

declare(strict_types=1);

namespace App\Actions\Todos;

use App\Models\User;
use Illuminate\Support\Facades\DB;

final class DeleteCompletedTodos
{
    /**
     * Deletes the account's completed tasks: all of them (null), those without a
     * category ('none'), or those in one category. Returns the ids it deleted, so the
     * app removes exactly those, including tasks completed on another device.
     *
     * @return list<string>
     */
    public function __invoke(User $user, ?string $category): array
    {
        $selected = $user->todos()->getQuery()->where('completed', true)->select('id');
        if ($category === 'none') {
            $selected->whereNull('category_id');
        } elseif ($category !== null) {
            $selected->where('category_id', $category);
        }

        // One statement, so a task changed in between is either deleted and reported,
        // or neither.
        $rows = DB::select(
            'delete from todos where id in ('.$selected->toSql().') returning id',
            $selected->getBindings(),
        );

        $ids = [];
        foreach ($rows as $row) {
            if (is_object($row) && property_exists($row, 'id') && is_string($row->id)) {
                $ids[] = $row->id;
            }
        }

        return $ids;
    }
}
