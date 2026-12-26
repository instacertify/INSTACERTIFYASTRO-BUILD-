<?php

namespace App\Http\Requests;

use App\Support\PaymentSettings;
use Illuminate\Foundation\Http\FormRequest;

class StorePaymentRequest extends FormRequest
{
    use Concerns\NormalizesTextInput;

    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $amount = $this->input('amount');

        $this->merge([
            // "1,50,000.00" or "₹ 1500" as typed from an invoice.
            'amount' => is_string($amount) ? $this->normalizeAmount($amount) : $amount,
            'email' => $this->normalizedInput('email', fn (string $v) => strtolower(trim($v))),
            'phone' => $this->normalizedInput('phone', fn (string $v) => preg_replace('/[^\d+]/', '', $v)),
            'invoice_number' => $this->normalizedInput('invoice_number', fn (string $v) => strtoupper(trim($v))),
        ]);
    }

    /** Accept invoice formatting without silently turning a negative or mistyped amount into another value. */
    private function normalizeAmount(string $amount): string
    {
        $value = trim($amount);
        $value = preg_replace('/^(?:₹|\$|€|£|Rs\.?|INR|USD|EUR|GBP|AED|SGD|AUD|CAD)\s*/iu', '', $value) ?? $value;
        $value = preg_replace('/\s*(?:INR|USD|EUR|GBP|AED|SGD|AUD|CAD)$/i', '', $value) ?? $value;
        if (preg_match('/^(?:\d+|\d{1,3}(?:,\d{2,3})+)(?:\.\d*)?$/', $value) || preg_match('/^\.\d+$/', $value)) {
            return str_replace(',', '', $value);
        }

        return $amount;
    }

    public function rules(): array
    {
        $settings = PaymentSettings::settings();

        return [
            'website' => ['prohibited'],
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'email:rfc', 'max:190'],
            'phone' => ['nullable', 'regex:/^\+?\d{8,15}$/'],
            'company' => ['nullable', 'string', 'max:160'],
            'invoice_number' => ['required', 'string', 'max:60', 'regex:/^[A-Z0-9\/\-_. ]+$/'],
            'amount' => ['required', 'numeric', 'decimal:0,2', 'min:'.$settings['minAmount'], 'max:'.$settings['maxAmount']],
            'note' => ['nullable', 'string', 'max:500'],
            'consent' => ['accepted'],
        ];
    }

    public function messages(): array
    {
        $settings = PaymentSettings::settings();
        $currency = $settings['currency'];

        return [
            'invoice_number.required' => 'Enter the invoice number shown on your invoice.',
            'phone.regex' => 'Please enter a valid phone number with country code.',
            'invoice_number.regex' => 'Use only the letters, numbers and - / . shown on your invoice.',
            'amount.decimal' => 'Enter the amount with at most two decimal places.',
            'amount.min' => "The minimum online payment is {$currency} ".number_format($settings['minAmount']).'.',
            'amount.max' => "Online payments are limited to {$currency} ".number_format($settings['maxAmount']).'. Please contact us for bank transfer details.',
            'website.prohibited' => 'Unable to submit the form.',
            'consent.accepted' => 'Please confirm that we may use these details to process this payment.',
        ];
    }
}
