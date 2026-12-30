<?php

namespace Database\Seeders;

use App\Models\Employee;
use Illuminate\Database\Seeder;

class EmployeeSeeder extends Seeder
{
    public function run(): void
    {
        $rows = [
            ['Hendra Saputra, S.E.', 'Kepala Subbagian Umum', '6281248317624'], ['Sitti Nurhaliza, S.Sos.', 'Analis Kebijakan Ahli Muda', '6281357241806'], ['Muh. Arif Rahman', 'Pranata Komputer', '6285241076359'], ['Ir. Wa Ode Sarina', 'Kepala Bidang Layanan', '6281178324960'], ['La Ode Fadli, S.STP.', 'Pengadministrasi Perkantoran', '6282165193074'], ['Nur Aisyah, S.Kom.', 'Pranata Komputer Ahli Pertama', '6281239185502'], ['Andi Rahmat, S.IP.', 'Analis Sumber Daya Manusia', '6285320674148'], ['Wa Muna, S.Pd.', 'Pengelola Informasi', '6281346829051'], ['Rahmat Hidayat, S.E.', 'Bendahara Pengeluaran', '6282256194387'], ['Dewi Sartika, A.Md.', 'Arsiparis Terampil', '6281273416905'], ['La Ode Aswar, S.Kom.', 'Pranata Komputer', '6285243061872'], ['Nurhayati, S.Sos.', 'Pengelola Pengaduan', '6281384752916'], ['Faisal Akbar, S.H.', 'Analis Hukum', '6282159073468'], ['Wa Rina, S.E.', 'Pengadministrasi Keuangan', '6285349712608'], ['Andi Putri Mahendra, S.IP.', 'Analis Kebijakan', '6281296547183'],
        ];
        foreach ($rows as [$nama, $jabatan, $nomor]) {
            Employee::updateOrCreate(['nomor_whatsapp' => $nomor], compact('nama', 'jabatan') + ['is_active' => true]);
        }
    }
}
