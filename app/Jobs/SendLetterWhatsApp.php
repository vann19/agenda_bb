<?php

namespace App\Jobs;

use App\Models\LetterNotification;
use App\Services\WhatsApp\WhatsAppSender;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Throwable;

class SendLetterWhatsApp implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public function __construct(
        public int $notificationId
    ) {}

    public function handle(WhatsAppSender $sender): void
    {
        $notification = LetterNotification::with('incomingLetter')
            ->find($this->notificationId);

        if (! $notification || ! $notification->incomingLetter) {
            return;
        }

        $letter = $notification->incomingLetter;

        if (! $letter->notification_consent || ! $notification->phone_number) {
            $notification->update([
                'status' => 'dilewati',
                'response' => 'Pengirim tidak memberikan persetujuan notifikasi atau nomor WhatsApp tidak tersedia.',
            ]);

            return;
        }

        try {
            $result = $sender->send(
                $notification->phone_number,
                $notification->message
            );

            $notification->update([
                'status' => $result->successful ? 'terkirim' : 'gagal',
                'response' => $result->response,
                'sent_at' => $result->successful ? now() : null,
            ]);
        } catch (Throwable $exception) {
            report($exception);

            $notification->update([
                'status' => 'gagal',
                'response' => $exception->getMessage(),
            ]);

            Log::error('Letter WhatsApp notification failed.', [
                'notification_id' => $notification->id,
                'exception' => $exception->getMessage(),
            ]);
        }
    }
}
