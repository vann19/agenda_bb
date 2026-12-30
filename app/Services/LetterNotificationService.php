<?php

namespace App\Services;

use App\Jobs\SendLetterWhatsApp;
use App\Models\IncomingLetter;
use App\Models\LetterNotification;
use App\Models\LetterStatusHistory;

class LetterNotificationService
{
    public function __construct(
        private LetterMessageFormatter $formatter
    ) {}

    /**
     * Create and queue a WhatsApp notification for a letter.
     */
    public function notifyStatusChange(
        IncomingLetter $letter,
        LetterStatusHistory $history
    ): ?LetterNotification {
        if (! $letter->notification_consent || ! $letter->sender_phone) {
            return null;
        }

        $notification = LetterNotification::create([
            'incoming_letter_id' => $letter->id,
            'letter_status_history_id' => $history->id,
            'phone_number' => $letter->sender_phone,
            'message' => $this->formatter->format($letter, $history),
            'type' => $history->status_type,
            'provider' => config('services.whatsapp_provider', 'log'),
            'status' => 'menunggu',
        ]);

        SendLetterWhatsApp::dispatch($notification->id)->afterCommit();

        return $notification;
    }

    /**
     * Create and queue the initial receipt notification.
     */
    public function notifyReceipt(
        IncomingLetter $letter
    ): ?LetterNotification {
        if (! $letter->notification_consent || ! $letter->sender_phone) {
            return null;
        }

        $notification = LetterNotification::create([
            'incoming_letter_id' => $letter->id,
            'letter_status_history_id' => null,
            'phone_number' => $letter->sender_phone,
            'message' => $this->formatter->format($letter),
            'type' => 'receipt',
            'provider' => config('services.whatsapp_provider', 'log'),
            'status' => 'menunggu',
        ]);

        SendLetterWhatsApp::dispatch($notification->id)->afterCommit();

        return $notification;
    }
}
