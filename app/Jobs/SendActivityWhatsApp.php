<?php

namespace App\Jobs;

use App\Models\ActivityRecipient;
use App\Models\WhatsappLog;
use App\Services\MessageFormatter;
use App\Services\WhatsApp\SendResult;
use App\Services\WhatsApp\WhatsAppSender;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Carbon;
use Throwable;

class SendActivityWhatsApp implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    /**
     * Tidak ada retry otomatis: bila hasil pengiriman tidak pasti, pesan tidak
     * diulang agar tidak dobel. Admin memakai tombol "Kirim ulang" bila perlu.
     */
    public int $tries = 1;

    public function __construct(public int $recipientId) {}

    public function handle(WhatsAppSender $sender, MessageFormatter $formatter): void
    {
        $recipient = ActivityRecipient::query()
            ->with(['activity', 'employee'])
            ->find($this->recipientId);

        if ($recipient === null || $recipient->activity === null || $recipient->employee === null) {
            return;
        }

        $message = $formatter->format($recipient->activity);

        try {
            $result = $sender->send($recipient->employee->nomor_whatsapp, $message);
        } catch (Throwable $exception) {
            report($exception);
            $result = new SendResult(false, 'Terjadi kesalahan tak terduga: '.$exception->getMessage());
        }

        $now = Carbon::now();
        $status = $result->successful ? 'terkirim' : 'gagal';

        $recipient->update([
            'status_wa' => $status,
            'sent_at' => $now,
            'response_log' => $result->response,
        ]);

        WhatsappLog::updateOrCreate(
            ['activity_id' => $recipient->activity_id, 'employee_id' => $recipient->employee_id],
            [
                'nomor_tujuan' => $recipient->employee->nomor_whatsapp,
                'isi_pesan' => $message,
                'status' => $status,
                'response' => $result->response,
                'sent_at' => $now,
            ],
        );
    }
}
