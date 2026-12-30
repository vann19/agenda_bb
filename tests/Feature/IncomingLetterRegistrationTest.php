<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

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

function letterRegistrationPayload(int $categoryId): array
{
    return [
        'letter_number' => '001/TEST/XII/2026',
        'sender_name' => 'Pengirim Pengujian',
        'sender_agency' => 'Instansi Pengujian',
        'sender_phone' => '081234567890',
        'subject' => 'Pengujian Nomor Registrasi',
        'description' => 'Surat untuk pengujian otomatis.',
        'letter_category_id' => $categoryId,
    ];
}

it('generates the first registration number when no sequence exists', function () {
    $this->actingAs($this->user)
        ->post(route('incoming-letters.store'), letterRegistrationPayload($this->categoryId))
        ->assertRedirect(route('incoming-letters.index'));

    $letter = DB::table('incoming_letters')->first();

    expect($letter->registration_number)
        ->toBe('SM/' . now()->format('Y') . '/0001');

    expect((int) DB::table('letter_registration_sequences')
        ->where('year', now()->year)
        ->value('last_number'))
        ->toBe(1);
});

it('increments registration numbers sequentially', function () {
    $this->actingAs($this->user);

    $this->post(route('incoming-letters.store'), letterRegistrationPayload($this->categoryId));
    $this->post(route('incoming-letters.store'), letterRegistrationPayload($this->categoryId));

    $numbers = DB::table('incoming_letters')
        ->orderBy('id')
        ->pluck('registration_number')
        ->all();

    expect($numbers)->toBe([
        'SM/' . now()->format('Y') . '/0001',
        'SM/' . now()->format('Y') . '/0002',
    ]);

    expect((int) DB::table('letter_registration_sequences')
        ->where('year', now()->year)
        ->value('last_number'))
        ->toBe(2);
});

it('continues the sequence from an existing number', function () {
    DB::table('letter_registration_sequences')->insert([
        'year' => now()->year,
        'last_number' => 10,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $this->actingAs($this->user)
        ->post(route('incoming-letters.store'), letterRegistrationPayload($this->categoryId))
        ->assertRedirect(route('incoming-letters.index'));

    $letter = DB::table('incoming_letters')->first();

    expect($letter->registration_number)
        ->toBe('SM/' . now()->format('Y') . '/0011');

    expect((int) DB::table('letter_registration_sequences')
        ->where('year', now()->year)
        ->value('last_number'))
        ->toBe(11);
});


it('rolls back the sequence and deletes the uploaded file when attachment insertion fails', function () {
    Storage::fake('local');

    // Simulasikan kegagalan ketika data lampiran dimasukkan.
    DB::statement("
        CREATE TRIGGER fail_letter_attachment_insert
        BEFORE INSERT ON letter_attachments
        BEGIN
            SELECT RAISE(ABORT, 'Simulated attachment insert failure');
        END
    ");

    $payload = letterRegistrationPayload($this->categoryId);

    $payload['attachment'] = UploadedFile::fake()->create(
        'surat.pdf',
        10,
        'application/pdf'
    );

    $this->withoutExceptionHandling();

    expect(fn () => $this->actingAs($this->user)
        ->post(route('incoming-letters.store'), $payload))
        ->toThrow(QueryException::class);

    // Surat harus ikut dibatalkan.
    expect(DB::table('incoming_letters')->count())->toBe(0);

    // Sequence tidak boleh tersisa atau bertambah.
    expect(DB::table('letter_registration_sequences')->count())->toBe(0);

    // File yang sudah diunggah harus dihapus.
    expect(Storage::disk('local')->allFiles('incoming-letters'))->toBe([]);
});
