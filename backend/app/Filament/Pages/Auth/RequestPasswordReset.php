<?php

namespace App\Filament\Pages\Auth;

use Filament\Auth\Pages\PasswordReset\RequestPasswordReset as BaseRequestPasswordReset;
use Filament\Notifications\Notification;
use Illuminate\Contracts\Support\Htmlable;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\HtmlString;

/** "Forgot password?" on the admin login: emails a reset link to the account's own address. */
class RequestPasswordReset extends BaseRequestPasswordReset
{
    public function getHeading(): string|Htmlable|null
    {
        return 'Reset your password';
    }

    public function getSubheading(): string|Htmlable|null
    {
        $login = parent::getSubheading();

        return new HtmlString(
            'Enter your team email and we will send a reset link if the account exists.'
            .($login ? '<div class="ic-login-back">'.$login->toHtml().'</div>' : '')
        );
    }

    protected function getFailureNotification(string $status): ?Notification
    {
        // Same answer whether or not the address has an account, so the form cannot be used to discover staff emails.
        if ($status === Password::INVALID_USER) {
            return $this->getSentNotification(Password::RESET_LINK_SENT);
        }

        return parent::getFailureNotification($status);
    }
}
