<?php

namespace App\Services;

use App\Models\Activity;

class MessageFormatter
{
    public function format(Activity $activity): string
    {
        return "*Agenda Kantor*\n\nKategori: {$activity->kategori_label}\nKegiatan: {$activity->nama_kegiatan}\nTempat: {$activity->tempat}\nWaktu: {$activity->waktu_kegiatan_label}\nCatatan: ".($activity->catatan ?: '—');
    }
}
