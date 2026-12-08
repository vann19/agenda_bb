<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Services\WhatsApp\WhatsAppSender;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class EmployeeMessageController extends Controller
{
    public function store(Request $request, Employee $employee, WhatsAppSender $sender): RedirectResponse
    {
        if (! $employee->is_active) {
            return back()->with('error', 'Pegawai tidak aktif, pesan tidak dikirim.');
        }

        $data = $request->validate(
            ['pesan' => ['required', 'string', 'max:1000']],
            ['pesan.required' => 'Pesan wajib diisi.', 'pesan.max' => 'Pesan maksimal 1000 karakter.'],
        );

        $result = $sender->send($employee->nomor_whatsapp, $data['pesan']);

        return $result->successful
            ? back()->with('success', "Pesan berhasil dikirim ke {$employee->nama}.")
            : back()->with('error', "Pesan ke {$employee->nama} gagal dikirim.");
    }
}
