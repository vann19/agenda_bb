<?php

namespace App\Http\Requests;

use App\Models\Activity;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateActivityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return ['kategori' => ['required', Rule::in(Activity::CATEGORIES)], 'nama_kegiatan' => ['required', 'string', 'max:255'], 'tempat' => ['required', 'string', 'max:255'], 'waktu_kegiatan' => ['required', 'date'], 'catatan' => ['nullable', 'string'], 'employee_ids' => ['required', 'array', 'min:1'], 'employee_ids.*' => ['integer', Rule::exists('employees', 'id')->where('is_active', true)]];
    }

    public function messages(): array
    {
        return ['kategori.required' => 'Kategori wajib dipilih.', 'kategori.in' => 'Kategori tidak valid.', 'nama_kegiatan.required' => 'Nama kegiatan wajib diisi.', 'tempat.required' => 'Tempat kegiatan wajib diisi.', 'waktu_kegiatan.required' => 'Tanggal dan jam kegiatan wajib diisi.', 'employee_ids.required' => 'Pilih minimal satu pegawai.', 'employee_ids.min' => 'Pilih minimal satu pegawai.', 'employee_ids.*.exists' => 'Pegawai tidak aktif atau tidak ditemukan.'];
    }
}
