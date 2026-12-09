<?php

declare(strict_types=1);

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

final class ResetPasswordRequest extends FormRequest
{
    use NormalizesEmail;

    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email', 'max:254'],
            'token' => ['required', 'string', 'max:255'],
            // The same rule as at registration: bcrypt uses only the first 72 bytes.
            'password' => ['required', 'string', 'min:8', 'max:72'],
        ];
    }

    public function token(): string
    {
        return $this->string('token')->toString();
    }
}
