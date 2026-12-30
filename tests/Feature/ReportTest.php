<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use App\Exports\IncomingLettersExport;
use Maatwebsite\Excel\Facades\Excel;

beforeEach(function () {
    $this->user = User::factory()->create([
        'role' => 'sekretariat',
    ]);

    $this->categoryId = DB::table('letter_categories')->insertGetId([
        'name' => 'Umum',
        'slug' => 'umum',
        'description' => null,
        'is_active' => true,
        'sort_order' => 1,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
});

function createReportLetter(int $categoryId, array $overrides = []): void
{
    $data = array_merge([
        'registration_number' => 'SM/TEST/' . Str::uuid(),
        'tracking_code' => Str::random(64),
        'letter_number' => '001/TEST/2026',
        'received_at' => now()->toDateTimeString(),
        'sender_name' => 'Pengirim Pengujian',
        'sender_agency' => 'Instansi Pengujian',
        'sender_phone' => '081234567890',
        'notification_consent' => false,
        'subject' => 'Surat Pengujian Laporan',
        'description' => 'Data untuk pengujian laporan.',
        'letter_category_id' => $categoryId,
        'source' => 'manual',
        'administrative_status' => 'baru_diterima',
        'follow_up_status' => 'belum_diteruskan',
        'verified_by' => null,
        'verified_at' => null,
        'created_by' => null,
        'notes' => null,
        'created_at' => now(),
        'updated_at' => now(),
    ], $overrides);

    DB::table('incoming_letters')->insert($data);
}

it('displays twelve months by default', function () {
    createReportLetter($this->categoryId);

    $this->actingAs($this->user)
        ->get(route('reports.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/index')
            ->has('monthlyStats', 12)
            ->where(
                'monthlyStats.0.month',
                now()->startOfMonth()->subMonths(11)->format('Y-m')
            )
            ->where(
                'monthlyStats.11.month',
                now()->format('Y-m')
            )
        );
});

it('displays all months in a date range longer than twelve months including empty months', function () {
    createReportLetter($this->categoryId, [
        'received_at' => '2025-01-15 09:00:00',
    ]);

    createReportLetter($this->categoryId, [
        'received_at' => '2026-01-15 09:00:00',
    ]);

    $this->actingAs($this->user)
        ->get(route('reports.index', [
            'received_from' => '2025-01-01',
            'received_to' => '2026-02-28',
        ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/index')
            ->has('monthlyStats', 14)
            ->where('monthlyStats.0.month', '2025-01')
            ->where('monthlyStats.0.total', 1)
            ->where('monthlyStats.1.month', '2025-02')
            ->where('monthlyStats.1.total', 0)
            ->where('monthlyStats.12.month', '2026-01')
            ->where('monthlyStats.12.total', 1)
            ->where('monthlyStats.13.month', '2026-02')
            ->where('monthlyStats.13.total', 0)
        );
});

it('applies source filters to report statistics and monthly charts', function () {
    createReportLetter($this->categoryId, [
        'source' => 'portal',
        'administrative_status' => 'terverifikasi',
        'follow_up_status' => 'sedang_diproses',
    ]);

    createReportLetter($this->categoryId, [
        'source' => 'manual',
        'administrative_status' => 'baru_diterima',
        'follow_up_status' => 'belum_diteruskan',
    ]);

    $this->actingAs($this->user)
        ->get(route('reports.index', [
            'source' => 'portal',
        ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/index')
            ->where('stats.total', 1)
            ->where('stats.forwarded', 1)
            ->where('stats.in_progress', 1)
            ->where('stats.completed', 0)
            ->where('monthlyStats.11.total', 1)
        );
});

it('applies category filters to report statistics, charts, and letter table', function () {
    $otherCategoryId = DB::table('letter_categories')->insertGetId([
        'name' => 'Kepegawaian',
        'slug' => 'kepegawaian',
        'description' => null,
        'is_active' => true,
        'sort_order' => 2,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    // Dua surat dengan kategori Umum.
    createReportLetter($this->categoryId, [
        'subject' => 'Surat Umum Pertama',
    ]);

    createReportLetter($this->categoryId, [
        'subject' => 'Surat Umum Kedua',
    ]);

    // Satu surat dengan kategori Kepegawaian.
    createReportLetter($otherCategoryId, [
        'subject' => 'Surat Kepegawaian',
    ]);

    $this->actingAs($this->user)
        ->get(route('reports.index', [
            'category' => $this->categoryId,
        ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/index')
            ->where('stats.total', 2)
            ->where('monthlyStats.11.total', 2)
            ->has('categoryStats', 1)
            ->has('letters.data', 2)
        );
});

it('applies administrative and follow-up status filters to report data', function () {
    createReportLetter($this->categoryId, [
        'administrative_status' => 'terverifikasi',
        'follow_up_status' => 'sedang_diproses',
        'subject' => 'Surat Sedang Diproses',
    ]);

    createReportLetter($this->categoryId, [
        'administrative_status' => 'baru_diterima',
        'follow_up_status' => 'belum_diteruskan',
        'subject' => 'Surat Baru Diterima',
    ]);

    createReportLetter($this->categoryId, [
        'administrative_status' => 'terverifikasi',
        'follow_up_status' => 'selesai',
        'subject' => 'Surat Selesai',
    ]);

    $this->actingAs($this->user)
        ->get(route('reports.index', [
            'administrative_status' => 'terverifikasi',
            'follow_up_status' => 'sedang_diproses',
        ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/index')
            ->where('stats.total', 1)
            ->where('stats.in_progress', 1)
            ->where('stats.completed', 0)
            ->where('monthlyStats.11.total', 1)
            ->has('letters.data', 1)
        );
});

it('applies received date range filters to report statistics and letter table', function () {
    createReportLetter($this->categoryId, [
        'received_at' => '2026-01-01 09:00:00',
        'subject' => 'Surat Sebelum Rentang',
    ]);

    createReportLetter($this->categoryId, [
        'received_at' => '2026-02-10 09:00:00',
        'subject' => 'Surat Dalam Rentang Pertama',
    ]);

    createReportLetter($this->categoryId, [
        'received_at' => '2026-02-28 15:00:00',
        'subject' => 'Surat Dalam Rentang Kedua',
    ]);

    createReportLetter($this->categoryId, [
        'received_at' => '2026-03-01 09:00:00',
        'subject' => 'Surat Setelah Rentang',
    ]);

    $this->actingAs($this->user)
        ->get(route('reports.index', [
            'received_from' => '2026-02-01',
            'received_to' => '2026-02-28',
        ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/index')
            ->where('stats.total', 2)
            ->has('monthlyStats', 1)
            ->where('monthlyStats.0.month', '2026-02')
            ->where('monthlyStats.0.total', 2)
            ->has('letters.data', 2)
        );
});

it('exports only letters matching the selected category filter', function () {
    Excel::fake();

    $otherCategoryId = DB::table('letter_categories')->insertGetId([
        'name' => 'Kepegawaian',
        'slug' => 'kepegawaian',
        'description' => null,
        'is_active' => true,
        'sort_order' => 2,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    createReportLetter($this->categoryId, [
        'subject' => 'Surat Umum untuk Ekspor',
    ]);

    createReportLetter($otherCategoryId, [
        'subject' => 'Surat Kepegawaian untuk Ekspor',
    ]);

    $this->actingAs($this->user)
        ->get(route('reports.export', [
            'category' => $this->categoryId,
        ]))
        ->assertOk();

    Excel::assertDownloaded(
        'laporan-surat-masuk-' . now()->format('Y-m-d-His') . '.xlsx',
        function (IncomingLettersExport $export) {
            $letters = $export->query()->get();

            return $letters->count() === 1
                && $letters->first()->subject === 'Surat Umum untuk Ekspor';
        }
    );
});

it('allows only admin and sekretariat to export reports', function () {
    Excel::fake();

    $admin = User::factory()->create([
        'role' => 'admin',
    ]);

    $sekretariat = User::factory()->create([
        'role' => 'sekretariat',
    ]);

    $pimpinan = User::factory()->create([
        'role' => 'pimpinan',
    ]);

    // Admin boleh melakukan ekspor.
    $this->actingAs($admin)
        ->get(route('reports.export'))
        ->assertOk();

    // Sekretariat boleh melakukan ekspor.
    $this->actingAs($sekretariat)
        ->get(route('reports.export'))
        ->assertOk();

    // Pimpinan tidak boleh melakukan ekspor.
    $this->actingAs($pimpinan)
        ->get(route('reports.export'))
        ->assertForbidden();

    Excel::assertDownloaded(
        'laporan-surat-masuk-' . now()->format('Y-m-d-His') . '.xlsx'
    );
});
