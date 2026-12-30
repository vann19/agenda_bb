<?php

use App\Jobs\SendLetterWhatsApp;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use App\Models\IncomingLetter;
use App\Models\LetterNotification;
use App\Services\LetterMessageFormatter;
use App\Services\WhatsApp\LogSender;
use App\Services\WhatsApp\SendResult;
use App\Services\WhatsApp\WhatsAppSender;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    config([
        'services.whatsapp_provider' => 'log',
    ]);

    $this->user = User::factory()->create([
        'role' => 'sekretariat',
    ]);

    $this->categoryId = DB::table('letter_categories')->insertGetId([
        'name' => 'Pengujian Notifikasi',
        'slug' => 'pengujian-notifikasi',
        'description' => null,
        'is_active' => true,
        'sort_order' => 1,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
});

function createLetterForNotificationTest(
    int $categoryId,
    bool $consent = true
): int {
    return DB::table('incoming_letters')->insertGetId([
        'registration_number' => 'SM/'.now()->format('Y').'/TEST01',
        'tracking_code' => bin2hex(random_bytes(32)),
        'letter_number' => '001/TEST/XII/2026',
        'received_at' => now(),
        'sender_name' => 'Pengirim Pengujian',
        'sender_agency' => 'Instansi Pengujian',
        'sender_phone' => '081234567890',
        'notification_consent' => $consent,
        'subject' => 'Pengujian Notifikasi Surat',
        'description' => 'Surat untuk pengujian notifikasi.',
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
    ]);
}

it('creates a notification and queues one WhatsApp job when a letter is verified with consent', function () {
    Queue::fake();

    $letterId = createLetterForNotificationTest(
        $this->categoryId,
        true
    );

    $this->actingAs($this->user)
        ->post(route('incoming-letters.verify', $letterId), [
            'administrative_status' => 'terverifikasi',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $notification = DB::table('letter_notifications')
        ->where('incoming_letter_id', $letterId)
        ->first();

    expect($notification)->not->toBeNull()
        ->and($notification->phone_number)->toBe('081234567890')
        ->and($notification->provider)->toBe('log')
        ->and($notification->status)->toBe('menunggu')
        ->and($notification->type)->toBe('administrative')
        ->and($notification->message)->toContain('Terverifikasi');

    expect(DB::table('letter_status_histories')
        ->where('incoming_letter_id', $letterId)
        ->count())->toBe(1);

    Queue::assertPushed(SendLetterWhatsApp::class, 1);
});

it('does not create a notification when the sender has not given consent', function () {
    Queue::fake();

    $letterId = createLetterForNotificationTest(
        $this->categoryId,
        false
    );

    $this->actingAs($this->user)
        ->post(route('incoming-letters.verify', $letterId), [
            'administrative_status' => 'terverifikasi',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(DB::table('letter_notifications')
        ->where('incoming_letter_id', $letterId)
        ->count())->toBe(0);

    Queue::assertNothingPushed();
});

it('sends the stored notification message and updates its status', function () {
    $letterId = createLetterForNotificationTest(
        $this->categoryId,
        true
    );

    $message = 'Surat Anda telah berhasil diverifikasi.';

    $notification = \App\Models\LetterNotification::create([
        'incoming_letter_id' => $letterId,
        'letter_status_history_id' => null,
        'parent_notification_id' => null,
        'phone_number' => '081234567890',
        'message' => $message,
        'type' => 'receipt',
        'provider' => 'log',
        'status' => 'menunggu',
    ]);

    $job = new SendLetterWhatsApp($notification->id);

    $job->handle(new \App\Services\WhatsApp\LogSender);

    $notification->refresh();

    expect($notification->status)->toBe('terkirim')
        ->and($notification->response)->not->toBeNull()
        ->and($notification->sent_at)->not->toBeNull()
        ->and($notification->message)->toBe($message);
});

it('marks notification as failed when WhatsApp provider rejects the message', function () {
    $letterId = createLetterForNotificationTest(
        $this->categoryId,
        true
    );

    $notification = \App\Models\LetterNotification::create([
        'incoming_letter_id' => $letterId,
        'letter_status_history_id' => null,
        'parent_notification_id' => null,
        'phone_number' => '081234567890',
        'message' => 'Pesan pengujian kegagalan.',
        'type' => 'receipt',
        'provider' => 'waha',
        'status' => 'menunggu',
    ]);

    $sender = Mockery::mock(WhatsAppSender::class);

    $sender->shouldReceive('send')
        ->once()
        ->with('081234567890', 'Pesan pengujian kegagalan.')
        ->andReturn(new SendResult(
            false,
            'Simulasi kegagalan provider.'
        ));

    $job = new SendLetterWhatsApp($notification->id);

    $job->handle($sender);

    $notification->refresh();

    expect($notification->status)->toBe('gagal')
        ->and($notification->response)->toBe('Simulasi kegagalan provider.')
        ->and($notification->sent_at)->toBeNull();
});

it('marks notification as failed when WhatsApp provider throws an exception', function () {
    $letterId = createLetterForNotificationTest(
        $this->categoryId,
        true
    );

    $notification = \App\Models\LetterNotification::create([
        'incoming_letter_id' => $letterId,
        'letter_status_history_id' => null,
        'parent_notification_id' => null,
        'phone_number' => '081234567890',
        'message' => 'Pesan pengujian exception.',
        'type' => 'receipt',
        'provider' => 'waha',
        'status' => 'menunggu',
    ]);

    $sender = Mockery::mock(WhatsAppSender::class);

    $sender->shouldReceive('send')
        ->once()
        ->andThrow(new RuntimeException('Koneksi WAHA terputus.'));

    $job = new SendLetterWhatsApp($notification->id);

    $job->handle($sender);

    $notification->refresh();

    expect($notification->status)->toBe('gagal')
        ->and($notification->response)->toBe('Koneksi WAHA terputus.')
        ->and($notification->sent_at)->toBeNull();
});

it('creates a notification when follow-up status changes', function () {
    Queue::fake();

    $letterId = createLetterForNotificationTest(
        $this->categoryId,
        true
    );

    DB::table('incoming_letters')
        ->where('id', $letterId)
        ->update([
            'follow_up_status' => 'sudah_diteruskan',
        ]);

    $this->actingAs($this->user)
        ->patch(route('incoming-letters.update-follow-up-status', $letterId), [
            'follow_up_status' => 'sedang_diproses',
            'notes' => 'Surat sedang ditindaklanjuti.',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $notification = DB::table('letter_notifications')
        ->where('incoming_letter_id', $letterId)
        ->first();

    expect($notification)->not->toBeNull()
        ->and($notification->type)->toBe('follow_up')
        ->and($notification->status)->toBe('menunggu')
        ->and($notification->message)->toContain('Sedang diproses')
        ->and($notification->message)->toContain('Tindak lanjut surat');

    expect(DB::table('letter_status_histories')
        ->where('incoming_letter_id', $letterId)
        ->where('status_type', 'follow_up')
        ->count())->toBe(1);

    Queue::assertPushed(SendLetterWhatsApp::class, 1);
});

it('creates a notification when follow-up is completed', function () {
    Queue::fake();

    $letterId = createLetterForNotificationTest(
        $this->categoryId,
        true
    );

    DB::table('incoming_letters')
        ->where('id', $letterId)
        ->update([
            'follow_up_status' => 'sedang_diproses',
        ]);

    $this->actingAs($this->user)
        ->patch(route('incoming-letters.update-follow-up-status', $letterId), [
            'follow_up_status' => 'selesai',
            'notes' => 'Tindak lanjut surat telah selesai.',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $notification = DB::table('letter_notifications')
        ->where('incoming_letter_id', $letterId)
        ->first();

    expect($notification)->not->toBeNull()
        ->and($notification->type)->toBe('follow_up')
        ->and($notification->status)->toBe('menunggu')
        ->and($notification->message)->toContain('Selesai');

    expect(DB::table('incoming_letters')
        ->where('id', $letterId)
        ->value('follow_up_status'))->toBe('selesai');

    Queue::assertPushed(SendLetterWhatsApp::class, 1);
});

it('creates a separate resend attempt and queues a WhatsApp job', function () {
    Queue::fake();

    $letterId = createLetterForNotificationTest(
        $this->categoryId,
        true
    );

    $originalMessage = 'Surat Anda telah berhasil diverifikasi.';

    $originalNotification = \App\Models\LetterNotification::create([
        'incoming_letter_id' => $letterId,
        'letter_status_history_id' => null,
        'parent_notification_id' => null,
        'phone_number' => '081234567890',
        'message' => $originalMessage,
        'type' => 'administrative',
        'provider' => 'waha',
        'status' => 'gagal',
        'response' => 'Koneksi WAHA terputus.',
    ]);

    $this->actingAs($this->user)
        ->post(route(
            'incoming-letters.notifications.resend',
            $originalNotification->id
        ))
        ->assertRedirect()
        ->assertSessionHas('success');

    $resend = DB::table('letter_notifications')
        ->where('parent_notification_id', $originalNotification->id)
        ->first();

    expect($resend)->not->toBeNull()
        ->and($resend->incoming_letter_id)->toBe($letterId)
        ->and($resend->phone_number)->toBe('081234567890')
        ->and($resend->message)->toBe($originalMessage)
        ->and($resend->type)->toBe('manual_resend')
        ->and($resend->provider)->toBe('log')
        ->and($resend->status)->toBe('menunggu');

    expect(DB::table('letter_notifications')
        ->where('id', $originalNotification->id)
        ->value('status'))->toBe('gagal');

    Queue::assertPushed(SendLetterWhatsApp::class, 1);
});

it('does not resend a notification that was already sent successfully', function () {
    Queue::fake();

    $letterId = createLetterForNotificationTest(
        $this->categoryId,
        true
    );

    $notification = \App\Models\LetterNotification::create([
        'incoming_letter_id' => $letterId,
        'letter_status_history_id' => null,
        'parent_notification_id' => null,
        'phone_number' => '081234567890',
        'message' => 'Surat berhasil diverifikasi.',
        'type' => 'administrative',
        'provider' => 'waha',
        'status' => 'terkirim',
        'response' => 'Message accepted.',
        'sent_at' => now(),
    ]);

    $this->actingAs($this->user)
        ->post(route(
            'incoming-letters.notifications.resend',
            $notification->id
        ))
        ->assertRedirect()
        ->assertSessionHasErrors('notification');

    expect(DB::table('letter_notifications')
        ->where('parent_notification_id', $notification->id)
        ->count())->toBe(0);

    Queue::assertNothingPushed();
});

it('does not resend a notification that is still pending', function () {
    Queue::fake();

    $letterId = createLetterForNotificationTest(
        $this->categoryId,
        true
    );

    $notification = \App\Models\LetterNotification::create([
        'incoming_letter_id' => $letterId,
        'letter_status_history_id' => null,
        'parent_notification_id' => null,
        'phone_number' => '081234567890',
        'message' => 'Surat sedang menunggu pengiriman.',
        'type' => 'administrative',
        'provider' => 'waha',
        'status' => 'menunggu',
    ]);

    $this->actingAs($this->user)
        ->post(route(
            'incoming-letters.notifications.resend',
            $notification->id
        ))
        ->assertRedirect()
        ->assertSessionHasErrors('notification');

    expect(DB::table('letter_notifications')
        ->where('parent_notification_id', $notification->id)
        ->count())->toBe(0);

    Queue::assertNothingPushed();
});

it('allows retrying the latest failed resend attempt under the original notification', function () {
    Queue::fake();

    $letterId = createLetterForNotificationTest(
        $this->categoryId,
        true
    );

    $original = \App\Models\LetterNotification::create([
        'incoming_letter_id' => $letterId,
        'letter_status_history_id' => null,
        'parent_notification_id' => null,
        'phone_number' => '081234567890',
        'message' => 'Surat Anda telah diverifikasi.',
        'type' => 'administrative',
        'provider' => 'waha',
        'status' => 'gagal',
        'response' => 'Koneksi terputus.',
    ]);

    // Percobaan pengiriman ulang pertama juga gagal.
    $firstAttempt = \App\Models\LetterNotification::create([
        'incoming_letter_id' => $letterId,
        'letter_status_history_id' => null,
        'parent_notification_id' => $original->id,
        'phone_number' => '081234567890',
        'message' => $original->message,
        'type' => 'manual_resend',
        'provider' => 'waha',
        'status' => 'gagal',
        'response' => 'Timeout.',
    ]);

    $this->actingAs($this->user)
        ->post(route(
            'incoming-letters.notifications.resend',
            $firstAttempt->id
        ))
        ->assertRedirect()
        ->assertSessionHas('success');

    $attempts = DB::table('letter_notifications')
        ->where('parent_notification_id', $original->id)
        ->orderBy('id')
        ->get();

    expect($attempts)->toHaveCount(2)
        ->and($attempts[1]->type)->toBe('manual_resend')
        ->and($attempts[1]->status)->toBe('menunggu')
        ->and($attempts[1]->parent_notification_id)->toBe($original->id);

    Queue::assertPushed(SendLetterWhatsApp::class, 1);
});

it('allows resending from the original notification when the latest attempt failed', function () {
    Queue::fake();

    $letterId = createLetterForNotificationTest(
        $this->categoryId,
        true
    );

    $original = \App\Models\LetterNotification::create([
        'incoming_letter_id' => $letterId,
        'letter_status_history_id' => null,
        'parent_notification_id' => null,
        'phone_number' => '081234567890',
        'message' => 'Surat Anda telah diverifikasi.',
        'type' => 'administrative',
        'provider' => 'waha',
        'status' => 'gagal',
    ]);

    \App\Models\LetterNotification::create([
        'incoming_letter_id' => $letterId,
        'letter_status_history_id' => null,
        'parent_notification_id' => $original->id,
        'phone_number' => '081234567890',
        'message' => $original->message,
        'type' => 'manual_resend',
        'provider' => 'waha',
        'status' => 'gagal',
        'response' => 'Timeout.',
    ]);

    $this->actingAs($this->user)
        ->post(route(
            'incoming-letters.notifications.resend',
            $original->id
        ))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(DB::table('letter_notifications')
        ->where('parent_notification_id', $original->id)
        ->count())->toBe(2);

    Queue::assertPushed(SendLetterWhatsApp::class, 1);
});

it('displays notification history to sekretariat with resend permission', function () {
    $letterId = createLetterForNotificationTest(
        $this->categoryId,
        true
    );

    $notificationId = DB::table('letter_notifications')->insertGetId([
        'incoming_letter_id' => $letterId,
        'letter_status_history_id' => null,
        'parent_notification_id' => null,
        'phone_number' => '081234567890',
        'message' => 'Surat Anda telah diverifikasi.',
        'type' => 'administrative',
        'provider' => 'log',
        'status' => 'gagal',
        'response' => 'Pengujian kegagalan.',
        'sent_at' => null,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $this->actingAs($this->user)
        ->get(route('incoming-letters.show', $letterId))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('incoming-letters/show')
            ->has('notifications', 1)
            ->where('notifications.0.id', $notificationId)
            ->where('notifications.0.status', 'gagal')
            ->where('notifications.0.can_resend', true)
        );
});

it('does not allow resending notification when sender consent is unavailable', function () {
    $letterId = createLetterForNotificationTest(
        $this->categoryId,
        false
    );

    DB::table('letter_notifications')->insert([
        'incoming_letter_id' => $letterId,
        'letter_status_history_id' => null,
        'parent_notification_id' => null,
        'phone_number' => '081234567890',
        'message' => 'Surat Anda telah diverifikasi.',
        'type' => 'administrative',
        'provider' => 'log',
        'status' => 'gagal',
        'response' => 'Pengujian kegagalan.',
        'sent_at' => null,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $this->actingAs($this->user)
        ->get(route('incoming-letters.show', $letterId))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('incoming-letters/show')
            ->has('notifications', 1)
            ->where('notifications.0.can_resend', false)
        );
});

it('does not expose notification history to pimpinan', function () {
    $letterId = createLetterForNotificationTest(
        $this->categoryId,
        true
    );

    DB::table('letter_notifications')->insert([
        'incoming_letter_id' => $letterId,
        'letter_status_history_id' => null,
        'parent_notification_id' => null,
        'phone_number' => '081234567890',
        'message' => 'Surat Anda telah diverifikasi.',
        'type' => 'administrative',
        'provider' => 'log',
        'status' => 'gagal',
        'response' => 'Pengujian kegagalan.',
        'sent_at' => null,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $pimpinan = User::factory()->create([
        'role' => 'pimpinan',
    ]);

    $this->actingAs($pimpinan)
        ->get(route('incoming-letters.show', $letterId))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('incoming-letters/show')
            ->has('notifications', 0)
        );
});