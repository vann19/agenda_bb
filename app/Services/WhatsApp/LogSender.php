<?php

namespace App\Services\WhatsApp;

use Illuminate\Support\Facades\Log;

class LogSender implements WhatsAppSender
{
    public function send(string $nomor, string $pesan): SendResult
    {
        Log::info('WhatsApp log sender', compact('nomor', 'pesan'));

        return new SendResult(true, 'Mode log: pesan tidak dikirim ke layanan eksternal.');
    }
}
