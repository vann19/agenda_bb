<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class EmployeeController extends Controller
{
    public function index(Request $request): Response
    {
        $employees = Employee::query()->when($request->q, fn ($q, $v) => $q->where(fn ($x) => $x->where('nama', 'like', "%{$v}%")->orWhere('jabatan', 'like', "%{$v}%")))->orderBy('nama')->paginate(15)->withQueryString();

        return Inertia::render('welcome', ['employeePage' => ['employees' => $employees->through(fn (Employee $e) => ['id' => $e->id, 'name' => $e->nama, 'job' => $e->jabatan, 'phone' => $e->nomor_whatsapp, 'active' => $e->is_active])]]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate(['nama' => ['required', 'string', 'max:255'], 'jabatan' => ['required', 'string', 'max:255'], 'nomor_whatsapp' => ['required', 'string', 'max:20'], 'is_active' => ['boolean']], ['nama.required' => 'Nama wajib diisi.', 'jabatan.required' => 'Jabatan wajib diisi.', 'nomor_whatsapp.required' => 'Nomor WhatsApp wajib diisi.']);
        $data['nomor_whatsapp'] = $this->normalize($data['nomor_whatsapp']);
        Employee::create($data);

        return back()->with('success', 'Pegawai berhasil ditambahkan.');
    }

    public function update(Request $request, Employee $employee): RedirectResponse
    {
        $data = $request->validate(['nama' => ['required', 'string', 'max:255'], 'jabatan' => ['required', 'string', 'max:255'], 'nomor_whatsapp' => ['required', 'string', 'max:20'], 'is_active' => ['boolean']]);
        $data['nomor_whatsapp'] = $this->normalize($data['nomor_whatsapp']);
        $employee->update($data);

        return back()->with('success', 'Pegawai berhasil diperbarui.');
    }

    public function destroy(Employee $employee): RedirectResponse
    {
        $employee->delete();

        return back()->with('success', 'Pegawai berhasil dihapus.');
    }

    private function normalize(string $phone): string
    {
        $phone = preg_replace('/\D+/', '', $phone) ?? '';

        return Str::startsWith($phone, '08') ? '62'.substr($phone, 1) : $phone;
    }
}
