<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EquipmentEnquiry;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class EquipmentEnquiryAttachmentController extends Controller
{
    public function __invoke(EquipmentEnquiry $enquiry): StreamedResponse
    {
        Gate::authorize('view', $enquiry);

        $disk = Storage::disk('local');
        abort_unless($enquiry->attachment_path && $disk->exists($enquiry->attachment_path), 404, 'This attachment is no longer stored.');

        activity()->performedOn($enquiry)->event('attachment_viewed')->log('Equipment enquiry attachment opened');

        $extension = strtolower(pathinfo($enquiry->attachment_path, PATHINFO_EXTENSION));
        $filename = Str::of($enquiry->attachment_name ?: 'enquiry-attachment')
            ->ascii()
            ->replaceMatches('/[^A-Za-z0-9 .-]/', '')
            ->trim()
            ->limit(80, '')
            ->whenEmpty(fn () => 'enquiry-attachment')
            .($extension ? ".{$extension}" : '');
        $inline = in_array($extension, ['pdf', 'jpg', 'jpeg', 'png', 'webp'], true);

        return $disk->response($enquiry->attachment_path, (string) $filename, [
            'Content-Type' => match (true) {
                $extension === 'pdf' => 'application/pdf',
                in_array($extension, ['jpg', 'jpeg'], true) => 'image/jpeg',
                $extension === 'png' => 'image/png',
                $extension === 'webp' => 'image/webp',
                default => 'application/octet-stream',
            },
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
            'Content-Security-Policy' => "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        ], $inline ? 'inline' : 'attachment');
    }
}
