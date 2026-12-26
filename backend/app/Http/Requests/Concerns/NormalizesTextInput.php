<?php

namespace App\Http\Requests\Concerns;

trait NormalizesTextInput
{
    /**
     * Normalize text before validation. Invalid types are left as they are so the
     * validation rules can return a 422 response instead of failing with a server error.
     */
    private function normalizedInput(string $field, callable $normalize, mixed $default = null): mixed
    {
        if (! $this->filled($field)) {
            return $default;
        }

        $value = $this->input($field);
        if (is_int($value) || is_float($value)) {
            $value = (string) $value;
        }

        return is_string($value) ? $normalize($value) : $value;
    }
}
