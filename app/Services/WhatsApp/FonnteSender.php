<?php

namespace App\Services\WhatsApp;

use Illuminate\Support\Facades\Http;

class FonnteSender implements WhatsAppSender
{
    public function send(string $nomor, string $pesan): SendResult
    {
        $response = Http::withHeaders(['Authorization' => (string) config('services.fonnte.token')])
            ->asForm()->post(rtrim((string) config('services.fonnte.base_url'), '/').'/send', ['target' => $nomor, 'message' => $pesan]);

        return new SendResult($response->successful() && (bool) $response->json('status'), $response->body());
    }
}
