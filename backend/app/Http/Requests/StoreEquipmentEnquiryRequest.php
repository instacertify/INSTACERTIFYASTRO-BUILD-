<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

class StoreEquipmentEnquiryRequest extends FormRequest
{
    use Concerns\NormalizesTextInput;

    public function authorize(): bool
    {
        return true;
    }

    public const ATTRIBUTION_LIMITS = [
        'landing_page' => 255, 'referrer' => 255, 'utm_source' => 100, 'utm_medium' => 100,
        'utm_campaign' => 150, 'utm_term' => 150, 'gclid' => 255,
    ];

    protected function prepareForValidation(): void
    {
        $attribution = [];
        foreach (self::ATTRIBUTION_LIMITS as $field => $limit) {
            if ($this->has($field)) {
                $value = $this->input($field);
                $attribution[$field] = is_string($value) ? Str::limit($value, $limit, '') : null;
            }
        }
        if (isset($attribution['landing_page']) && ! preg_match('#^/(?!/)[^?\#]*$#', $attribution['landing_page'])) {
            $attribution['landing_page'] = null;
        }
        $this->merge([
            ...$attribution,
            'email' => $this->normalizedInput('email', fn (string $v) => strtolower(trim($v))),
            'phone' => $this->normalizedInput('phone', fn (string $v) => preg_replace('/[^\d+]/', '', $v)),
            'source_page' => $this->normalizedInput('source_page', fn (string $v) => Str::limit($v, 255, '')),
            'country' => $this->normalizedInput('country', fn (string $v) => trim($v), 'India'),
        ]);
    }

    public function rules(): array
    {
        return [
            'website' => ['prohibited'],
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required_without:phone', 'nullable', 'email:rfc', 'max:190'],
            'phone' => ['required_without:email', 'nullable', 'regex:/^\+?\d{8,15}$/'],
            'company' => ['nullable', 'string', 'max:160'],
            'country' => ['nullable', 'string', 'max:64'],
            'delivery_location' => ['nullable', 'string', 'max:190'],
            'quantity' => ['nullable', 'string', 'max:40'],
            'requirements' => ['nullable', 'string', 'max:3000'],
            'product_name' => ['nullable', 'string', 'max:190'],
            'model_number' => ['nullable', 'string', 'max:120'],
            'instrument_slug' => ['nullable', 'string', 'max:160'],
            'category_slug' => ['nullable', 'string', 'max:160'],
            'source_page' => ['nullable', 'string', 'max:255'],
            ...array_map(fn (int $limit) => ['nullable', 'string', 'max:'.$limit], self::ATTRIBUTION_LIMITS),
            'attachment' => ['nullable', 'file', 'max:5120', 'mimes:pdf,jpg,jpeg,png,webp,doc,docx', 'extensions:pdf,jpg,jpeg,png,webp,doc,docx'],
            'consent' => ['accepted'],
        ];
    }

    public function messages(): array
    {
        return [
            'email.required_without' => 'Please share an email or phone number so we can reach you.',
            'phone.required_without' => 'Please share a phone number or email so we can reach you.',
            'phone.regex' => 'Please enter a valid phone number with country code.',
            'consent.accepted' => 'Please agree to be contacted about your enquiry.',
            'website.prohibited' => 'Unable to submit the form.',
        ];
    }
}
