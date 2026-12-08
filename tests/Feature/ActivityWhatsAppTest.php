<?php

use App\Jobs\SendActivityWhatsApp;
use App\Models\Activity;
use App\Models\Employee;
use App\Models\User;
use App\Models\WhatsappLog;
use App\Services\MessageFormatter;
use App\Services\WhatsApp\WahaSender;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;

beforeEach(function () {
    config([
        'services.whatsapp_provider' => 'waha',
        'services.waha.url' => 'http://waha.test',
        'services.waha.api_key' => 'test-key',
        'services.waha.session' => 'sekretaris',
        'services.waha.send_delay_seconds' => 7,
    ]);
});

function fakeWaha(array $phonesWithoutWhatsApp = []): void
{
    Http::fake(function ($request) use ($phonesWithoutWhatsApp) {
        if (str_contains($request->url(), '/api/contacts/check-exists')) {
            $phone = (string) $request['phone'];

            return in_array($phone, $phonesWithoutWhatsApp, true)
                ? Http::response(['numberExists' => false], 200)
                : Http::response(['numberExists' => true, 'chatId' => $phone.'@c.us'], 200);
        }

        return Http::response(['ok' => true], 200);
    });
}

it('checks the number then sends text using the chat id from WAHA', function () {
    fakeWaha();

    $result = (new WahaSender)->send('0812-3456-789', 'Halo pegawai');

    expect($result->successful)->toBeTrue();

    Http::assertSent(fn ($request) => str_contains($request->url(), '/api/contacts/check-exists')
        && $request['phone'] === '628123456789'
        && $request['session'] === 'sekretaris'
        && $request->hasHeader('X-Api-Key', 'test-key'));

    Http::assertSent(fn ($request) => str_contains($request->url(), '/api/sendText')
        && $request['chatId'] === '628123456789@c.us'
        && $request['text'] === 'Halo pegawai'
        && $request['session'] === 'sekretaris');
});

it('does not send when the number is not registered on WhatsApp', function () {
    fakeWaha(['628000000000']);

    $result = (new WahaSender)->send('628000000000', 'Halo');

    expect($result->successful)->toBeFalse();
    expect($result->response)->toContain('tidak terdaftar');

    Http::assertNotSent(fn ($request) => str_contains($request->url(), '/api/sendText'));
});

it('queues one delayed job per recipient and pre-records a waiting status', function () {
    Queue::fake();
    $user = User::factory()->create();
    $employees = Employee::factory()->count(3)->create();

    $this->actingAs($user)->post(route('activities.store'), [
        'kategori' => 'kunjungan',
        'nama_kegiatan' => 'Rapat koordinasi test',
        'tempat' => 'Ruang Rapat',
        'waktu_kegiatan' => now()->addDay()->format('Y-m-d H:i'),
        'employee_ids' => $employees->pluck('id')->all(),
    ])->assertRedirect();

    Queue::assertPushed(SendActivityWhatsApp::class, 3);
    Queue::assertPushed(fn (SendActivityWhatsApp $job) => $job->delay !== null);

    $delays = Queue::pushed(SendActivityWhatsApp::class)->map(fn (SendActivityWhatsApp $job) => $job->delay);

    expect($delays)->toHaveCount(3);
    expect($delays->min()->diffInSeconds($delays->max()))->toBeGreaterThanOrEqual(10);
    expect(WhatsappLog::where('status', 'menunggu')->count())->toBe(3);
});

it('sends the queued message with the same fields as the form preview', function () {
    fakeWaha();
    $user = User::factory()->create();
    $employee = Employee::factory()->create(['nomor_whatsapp' => '628123456789']);
    $activity = Activity::factory()->create([
        'created_by' => $user->id,
        'kategori' => 'kunjungan',
        'nama_kegiatan' => 'Kegiatan Persiapan Zoom',
        'tempat' => 'Gedung aula',
        'catatan' => 'Bawa laptop',
    ]);
    $activity->employees()->attach($employee);
    $recipient = $activity->recipients()->first();

    (new SendActivityWhatsApp($recipient->id))->handle(new WahaSender, app(MessageFormatter::class));

    $sent = Http::recorded()->first(fn ($pair) => str_contains($pair[0]->url(), '/api/sendText'))[0]['text'];

    expect($sent)
        ->toStartWith("*Agenda Kantor*\n\nKategori: Kunjungan\nKegiatan: Kegiatan Persiapan Zoom\nTempat: Gedung aula\nWaktu: ")
        ->toContain('Catatan: Bawa laptop')
        ->not->toContain('Kontak Sekretaris');

    expect($recipient->fresh()->status_wa)->toBe('terkirim');
    expect(WhatsappLog::where('activity_id', $activity->id)->first()->status)->toBe('terkirim');
});

it('keeps sending to other recipients when one number fails', function () {
    fakeWaha(['628000000002']);
    $user = User::factory()->create();
    $employees = collect([
        Employee::factory()->create(['nomor_whatsapp' => '628000000001']),
        Employee::factory()->create(['nomor_whatsapp' => '628000000002']),
        Employee::factory()->create(['nomor_whatsapp' => '628000000003']),
    ]);
    $activity = Activity::factory()->create(['created_by' => $user->id]);
    $activity->employees()->attach($employees->pluck('id'));

    $activity->recipients->each(
        fn ($recipient) => (new SendActivityWhatsApp($recipient->id))->handle(new WahaSender, app(MessageFormatter::class))
    );

    expect($activity->recipients()->where('status_wa', 'terkirim')->count())->toBe(2);
    expect($activity->recipients()->where('status_wa', 'gagal')->count())->toBe(1);
    expect(WhatsappLog::where('status', 'gagal')->first()->nomor_tujuan)->toBe('628000000002');
});

it('keeps the activity saved even when every delivery fails', function () {
    Http::fake(['*' => Http::response(['error' => 'down'], 500)]);
    $user = User::factory()->create();
    $employee = Employee::factory()->create();

    $this->actingAs($user)->post(route('activities.store'), [
        'kategori' => 'koordinasi',
        'nama_kegiatan' => 'Kegiatan gagal kirim',
        'tempat' => 'Ruang Rapat',
        'waktu_kegiatan' => now()->addDay()->format('Y-m-d H:i'),
        'employee_ids' => [$employee->id],
    ])->assertRedirect();

    expect(Activity::where('nama_kegiatan', 'Kegiatan gagal kirim')->exists())->toBeTrue();
    expect(WhatsappLog::where('status', 'gagal')->count())->toBe(1);
});

it('resends only failed and waiting recipients', function () {
    Queue::fake();
    $user = User::factory()->create();
    $activity = Activity::factory()->create(['created_by' => $user->id]);
    $activity->employees()->attach(Employee::factory()->create(), ['status_wa' => 'gagal']);
    $activity->employees()->attach(Employee::factory()->create(), ['status_wa' => 'terkirim']);

    $this->actingAs($user)->from(route('activities.show', $activity))
        ->post(route('activities.resend', $activity))
        ->assertSessionHas('success');

    Queue::assertPushed(SendActivityWhatsApp::class, 1);
});

it('requires authentication to send activity messages', function () {
    Http::fake();
    $employee = Employee::factory()->create();

    $this->post(route('activities.store'), [
        'kategori' => 'kunjungan',
        'nama_kegiatan' => 'Tanpa login',
        'tempat' => 'Ruang Rapat',
        'waktu_kegiatan' => now()->addDay()->format('Y-m-d H:i'),
        'employee_ids' => [$employee->id],
    ])->assertRedirect(route('login'));

    expect(Activity::count())->toBe(0);
    Http::assertNothingSent();
});
