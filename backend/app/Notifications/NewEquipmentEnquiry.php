<?php

namespace App\Notifications;

use App\Models\EquipmentEnquiry;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class NewEquipmentEnquiry extends Notification
{
    public function __construct(public EquipmentEnquiry $enquiry) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $enquiry = $this->enquiry;

        return (new MailMessage)
            ->subject('New equipment enquiry: '.($enquiry->product_name ?: $enquiry->name))
            ->greeting('New equipment quotation request')
            ->line('**Enquiry ID:** '.$enquiry->uuid)
            ->line('**Name:** '.$enquiry->name)
            ->line('**Email:** '.($enquiry->email ?? '—'))
            ->line('**Phone:** '.($enquiry->phone ?? '—'))
            ->line('**Company:** '.($enquiry->company ?? '—'))
            ->line('**Product:** '.($enquiry->product_name ?? '—'))
            ->line('**Model:** '.($enquiry->model_number ?? '—'))
            ->line('**Quantity:** '.($enquiry->quantity ?? '—'))
            ->line('**Country:** '.($enquiry->country ?? '—'))
            ->line('**Delivery location:** '.($enquiry->delivery_location ?? '—'))
            ->line('**Requirements:** '.($enquiry->requirements ?? '—'))
            ->line('**Attachment:** '.($enquiry->attachment_name ? $enquiry->attachment_name.' (open it in Admin → Equipment enquiries)' : '—'))
            ->line('**Submitted on page:** '.($enquiry->source_page ?? '—'));
    }
}
