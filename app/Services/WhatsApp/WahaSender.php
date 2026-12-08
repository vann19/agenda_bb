<?php

namespace App\Services\WhatsApp;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

class WahaSender implements WhatsAppSender
{
    public function send(string $nomor, string $pesan): SendResult
    {
        $phone = $this->normalizePhone($nomor);

        try {
            $exists = Http::timeout(15)
                ->withHeaders(['X-Api-Key' => (string) config('services.waha.api_key')])
                ->get(rtrim((string) config('services.waha.url'), '/').'/api/contacts/check-exists', [
                    'session' => (string) config('services.waha.session'),
                    'phone' => $phone,
                ]);

            if (! $exists->successful()) {
                return new SendResult(false, 'Pengecekan nomor ditolak WAHA: HTTP '.$exists->status());
            }

            $chatId = $exists->json('chatId');
            if ($exists->json('numberExists') !== true || ! is_string($chatId) || $chatId === '') {
                return new SendResult(false, 'Nomor tidak terdaftar di WhatsApp.');
            }

            $response = Http::timeout(30)
                ->withHeaders(['X-Api-Key' => (string) config('services.waha.api_key')])
                ->post(rtrim((string) config('services.waha.url'), '/').'/api/sendText', [
                    'session' => (string) config('services.waha.session'),
                    'chatId' => $chatId,
                    'text' => $pesan,
                ]);
        } catch (ConnectionException $exception) {
            return new SendResult(false, 'WAHA tidak dapat dihubungi: '.$exception->getMessage());
        }

        return new SendResult($response->successful(), $response->successful() ? 'Pesan diterima WAHA.' : 'WAHA menolak pengiriman: HTTP '.$response->status());
    }

    private function normalizePhone(string $phone): string
    {
        $phone = preg_replace('/\D+/', '', $phone) ?? '';

        return str_starts_with($phone, '0') ? '62'.substr($phone, 1) : $phone;
    }
}
