<?php

namespace App\Services;

use App\Models\IncomingLetter;
use App\Models\LetterStatusHistory;

class LetterMessageFormatter
{
    /**
     * Format WhatsApp notification for a letter status change.
     */
    public function format(
        IncomingLetter $letter,
        ?LetterStatusHistory $history = null
    ): string {
        $greeting = "Yth. {$letter->sender_name},\n\n";

        if ($history === null) {
            return $greeting
                . "Surat Anda telah berhasil diterima oleh Balai Bahasa Provinsi Sulawesi Tenggara.\n\n"
                . "Nomor registrasi: {$letter->registration_number}\n"
                . "Perihal: {$letter->subject}\n\n"
                . "Gunakan kode pelacakan berikut untuk memantau status surat:\n"
                . "{$letter->tracking_code}\n\n"
                . "Terima kasih.";
        }

        $statusLabels = [
            'baru_diterima' => 'Baru diterima',
            'menunggu_verifikasi' => 'Menunggu verifikasi',
            'terverifikasi' => 'Terverifikasi',
            'perlu_perbaikan' => 'Memerlukan perbaikan',
            'belum_diteruskan' => 'Belum diteruskan',
            'sudah_diteruskan' => 'Sudah diteruskan',
            'sedang_diproses' => 'Sedang diproses',
            'selesai' => 'Selesai',
        ];

        $statusLabel = $statusLabels[$history->new_status]
            ?? $history->new_status;

        $statusTypeLabel = match ($history->status_type) {
            'administrative' => 'Administrasi surat',
            'follow_up' => 'Tindak lanjut surat',
            default => 'Status surat',
        };

        return $greeting
            . "Terdapat pembaruan status surat Anda.\n\n"
            . "Nomor registrasi: {$letter->registration_number}\n"
            . "Perihal: {$letter->subject}\n"
            . "{$statusTypeLabel}: {$statusLabel}\n\n"
            . "Kode pelacakan:\n"
            . "{$letter->tracking_code}\n\n"
            . "Terima kasih.";
    }
}
