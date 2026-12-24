<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

class StoreEquipmentEnquiryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'email' => $this->filled('email') ? strtolower(trim((string) $this->input('email'))) : null,
            'phone' => $this->filled('phone') ? preg_replace('/[^\d+]/', '', (string) $this->input('phone')) : null,
            'source_page' => $this->filled('source_page') ? Str::limit((string) $this->input('source_page'), 255, '') : null,
            'country' => $this->filled('country') ? trim((string) $this->input('country')) : 'India',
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
