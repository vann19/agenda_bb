<?php

namespace Database\Seeders;

use App\Models\Activity;
use App\Models\ActivityRecipient;
use App\Models\Employee;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class ActivitySeeder extends Seeder
{
    public function run(): void
    {
        $user = User::first();
        $employees = Employee::all();
        if (! $user || $employees->isEmpty()) {
            return;
        }
        $categories = array_merge(array_fill(0, 19, 'kunjungan'), array_fill(0, 13, 'permintaan_layanan'), array_fill(0, 15, 'koordinasi'));
        $names = ['Kunjungan kerja Kepala Biro Organisasi', 'Pendampingan pembaruan data kepegawaian', 'Koordinasi teknis layanan informasi publik', 'Peninjauan ruang pelayanan terpadu', 'Permintaan dukungan perangkat rapat', 'Rapat evaluasi program kerja', 'Konsultasi tata kelola administrasi', 'Verifikasi dokumen pelayanan', 'Koordinasi persiapan kegiatan daerah', 'Kunjungan tim evaluasi provinsi'];
        $places = ['Ruang Rapat Lt. 2', 'Kantor Bupati Konawe', 'Aula Dinas Kominfo Prov. Sultra'];
        $now = Carbon::now();
        foreach ($categories as $i => $category) {
            $date = $now->copy()->startOfMonth()->addDays(($i * 3) % max(1, $now->daysInMonth))->setTime(8 + ($i % 8), [0, 30][($i % 2)]);
            $activity = Activity::create(['kategori' => $category, 'nama_kegiatan' => $names[$i % count($names)].' — '.str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT), 'tempat' => $places[$i % count($places)], 'waktu_kegiatan' => $date, 'catatan' => $i % 4 === 0 ? 'Mohon hadir 15 menit sebelum kegiatan dimulai.' : null, 'created_by' => $user->id]);
            $count = 3 + ($i % 6);
            foreach ($employees->random(min($count, $employees->count())) as $j => $employee) {
                $status = $i % 7 === 0 && $j === 0 ? 'gagal' : ($i % 5 === 0 ? 'menunggu' : 'terkirim');
                ActivityRecipient::create(['activity_id' => $activity->id, 'employee_id' => $employee->id, 'status_wa' => $status, 'sent_at' => $status === 'menunggu' ? null : $date->copy()->subMinutes(20), 'response_log' => $status === 'gagal' ? 'Nomor tujuan tidak terdaftar.' : null]);
            }
        }
    }
}
