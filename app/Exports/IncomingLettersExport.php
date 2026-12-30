<?php

namespace App\Exports;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class IncomingLettersExport implements FromQuery, ShouldAutoSize, WithHeadings, WithMapping
{
    /**
     * @param array{
     *     search?: string|null,
     *     category?: int|null,
     *     administrative_status?: string|null,
     *     follow_up_status?: string|null,
     *     source?: string|null,
     *     received_from?: string|null,
     *     received_to?: string|null
     * } $filters
     */
    public function __construct(
        private readonly array $filters = []
    ) {}

    public function query(): Builder
    {
        return DB::table('incoming_letters')
            ->leftJoin(
                'letter_categories',
                'incoming_letters.letter_category_id',
                '=',
                'letter_categories.id'
            )
            ->select([
                'incoming_letters.registration_number',
                'incoming_letters.letter_number',
                'incoming_letters.received_at',
                'incoming_letters.sender_name',
                'incoming_letters.sender_agency',
                'incoming_letters.sender_phone',
                'incoming_letters.subject',
                'incoming_letters.administrative_status',
                'incoming_letters.follow_up_status',
                'incoming_letters.source',
                'letter_categories.name as category_name',
            ])
            ->when($this->filters['search'] ?? null, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('incoming_letters.registration_number', 'like', "%{$search}%")
                        ->orWhere('incoming_letters.letter_number', 'like', "%{$search}%")
                        ->orWhere('incoming_letters.sender_name', 'like', "%{$search}%")
                        ->orWhere('incoming_letters.sender_agency', 'like', "%{$search}%")
                        ->orWhere('incoming_letters.subject', 'like', "%{$search}%");
                });
            })
            ->when($this->filters['category'] ?? null, function ($query, $category) {
                $query->where('incoming_letters.letter_category_id', $category);
            })
            ->when($this->filters['administrative_status'] ?? null, function ($query, $status) {
                $query->where('incoming_letters.administrative_status', $status);
            })
            ->when($this->filters['follow_up_status'] ?? null, function ($query, $status) {
                $query->where('incoming_letters.follow_up_status', $status);
            })
            ->when($this->filters['source'] ?? null, function ($query, $source) {
                $query->where('incoming_letters.source', $source);
            })
            ->when($this->filters['received_from'] ?? null, function ($query, $date) {
                $query->whereDate('incoming_letters.received_at', '>=', $date);
            })
            ->when($this->filters['received_to'] ?? null, function ($query, $date) {
                $query->whereDate('incoming_letters.received_at', '<=', $date);
            })
            ->orderByDesc('incoming_letters.received_at');
    }

    public function headings(): array
    {
        return [
            'Nomor Registrasi',
            'Nomor Surat',
            'Tanggal Diterima',
            'Nama Pengirim',
            'Instansi Pengirim',
            'Nomor Telepon',
            'Perihal',
            'Kategori',
            'Status Administrasi',
            'Status Tindak Lanjut',
            'Sumber Penerimaan',
        ];
    }

    public function map($letter): array
    {
        return [
            $letter->registration_number,
            $letter->letter_number ?? '-',
            $letter->received_at
                ? date('d/m/Y H:i', strtotime($letter->received_at))
                : '-',
            $letter->sender_name,
            $letter->sender_agency ?? '-',
            $letter->sender_phone ?? '-',
            $letter->subject,
            $letter->category_name ?? '-',
            $this->administrativeStatusLabel($letter->administrative_status),
            $this->followUpStatusLabel($letter->follow_up_status),
            $letter->source === 'portal'
                ? 'Portal Website'
                : 'Manual Sekretariat',
        ];
    }

    private function administrativeStatusLabel(string $status): string
    {
        return [
            'baru_diterima' => 'Baru Diterima',
            'menunggu_verifikasi' => 'Menunggu Verifikasi',
            'terverifikasi' => 'Terverifikasi',
            'perlu_perbaikan' => 'Perlu Perbaikan',
        ][$status] ?? $status;
    }

    private function followUpStatusLabel(string $status): string
    {
        return [
            'belum_diteruskan' => 'Belum Diteruskan',
            'sudah_diteruskan' => 'Sudah Diteruskan',
            'sedang_diproses' => 'Sedang Diproses',
            'selesai' => 'Selesai',
        ][$status] ?? $status;
    }
}
