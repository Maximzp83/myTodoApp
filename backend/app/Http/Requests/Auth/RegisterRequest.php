<?php

declare(strict_types=1);

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class RegisterRequest extends FormRequest
{
    use NormalizesEmail;

    /** @return array<string, list<mixed>> */
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email:rfc', 'max:254', Rule::unique('users', 'email')],
            // bcrypt uses only the first 72 bytes of a password.
            'password' => ['required', 'string', 'min:8', 'max:72'],
        ];
    }
}
