<?php

use App\Jobs\SendActivityWhatsApp;
use App\Models\Activity;
use App\Models\Employee;
use App\Models\User;
use App\Models\WhatsappLog;
use App\Services\MessageFormatter;
use App\Services\WhatsApp\SendResult;
use App\Services\WhatsApp\WhatsAppSender;
use Illuminate\Support\Facades\Queue;

it('stores an activity with recipients and dispatches one job per recipient', function () {
    Queue::fake();
    $user = User::factory()->create();
    $employees = Employee::factory()->count(2)->create();

    $response = $this->actingAs($user)->post(route('activities.store'), [
        'kategori' => 'kunjungan',
        'nama_kegiatan' => 'Rapat koordinasi test',
        'tempat' => 'Ruang Rapat Lt. 2',
        'waktu_kegiatan' => now()->addDay()->format('Y-m-d H:i'),
        'employee_ids' => $employees->pluck('id')->all(),
    ]);

    $response->assertRedirect();
    expect(Activity::first()->employees)->toHaveCount(2);
    Queue::assertPushed(SendActivityWhatsApp::class, 2);
});

it('requires at least one active recipient', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post(route('activities.store'), [
        'kategori' => 'kunjungan',
        'nama_kegiatan' => 'Rapat tanpa penerima',
        'tempat' => 'Ruang Rapat Lt. 2',
        'waktu_kegiatan' => now()->addDay()->format('Y-m-d H:i'),
        'employee_ids' => [],
    ]);

    $response->assertSessionHasErrors('employee_ids');
    expect(Activity::count())->toBe(0);
});

it('filters dashboard activities by category', function () {
    $user = User::factory()->create();
    $employee = Employee::factory()->create();
    Activity::factory()->create(['created_by' => $user->id, 'kategori' => 'kunjungan', 'waktu_kegiatan' => now()])->employees()->attach($employee);
    Activity::factory()->create(['created_by' => $user->id, 'kategori' => 'koordinasi', 'waktu_kegiatan' => now()])->employees()->attach($employee);

    $response = $this->actingAs($user)->get(route('dashboard', ['kategori' => 'kunjungan']));

    $response->assertOk()->assertInertia(fn ($page) => $page->where('dashboard.activities.total', 1));
});

it('redirects to the activity list after deleting from a detail page', function () {
    $user = User::factory()->create();
    $activity = Activity::factory()->create(['created_by' => $user->id]);

    $response = $this->actingAs($user)
        ->from(route('activities.show', $activity))
        ->delete(route('activities.destroy', $activity));

    $response->assertRedirect(route('activities.index'));
    $this->actingAs($user)->get(route('activities.index'))->assertOk();
    expect(Activity::find($activity->id))->toBeNull();
});

it('sends queued messages to every recipient of a group activity', function () {
    $this->mock(WhatsAppSender::class, function ($mock) {
        $mock->shouldReceive('send')->times(3)->andReturn(new SendResult(true, 'ok'));
    });
    $user = User::factory()->create();
    $employees = Employee::factory()->count(3)->create();
    $activity = Activity::factory()->create(['created_by' => $user->id]);
    $activity->employees()->attach($employees->pluck('id'));

    foreach ($activity->recipients()->pluck('id') as $recipientId) {
        (new SendActivityWhatsApp($recipientId))->handle(app(WhatsAppSender::class), app(MessageFormatter::class));
    }

    expect($activity->recipients()->where('status_wa', 'terkirim')->count())->toBe(3);
});

it('skips queued messages whose activity was deleted without failing', function () {
    $user = User::factory()->create();
    $employee = Employee::factory()->create();
    $activity = Activity::factory()->create(['created_by' => $user->id]);
    $activity->employees()->attach($employee);
    $recipientId = $activity->recipients()->value('id');
    $activity->delete();

    (new SendActivityWhatsApp($recipientId))->handle(app(WhatsAppSender::class), app(MessageFormatter::class));

    expect(WhatsappLog::count())->toBe(0);
});

it('dispatches resend jobs for failed and waiting recipients', function () {
    Queue::fake();
    $user = User::factory()->create();
    $activity = Activity::factory()->create(['created_by' => $user->id]);
    $activity->employees()->attach(Employee::factory()->create(), ['status_wa' => 'gagal']);
    $activity->employees()->attach(Employee::factory()->create(), ['status_wa' => 'terkirim']);

    $this->actingAs($user)->from(route('activities.show', $activity))->post(route('activities.resend', $activity))->assertSessionHas('success');

    Queue::assertPushed(SendActivityWhatsApp::class, 1);
});

it('reports an error instead of resending when no recipient needs it', function () {
    Queue::fake();
    $user = User::factory()->create();
    $activity = Activity::factory()->create(['created_by' => $user->id]);
    $activity->employees()->attach(Employee::factory()->create(), ['status_wa' => 'terkirim']);

    $this->actingAs($user)->from(route('activities.show', $activity))->post(route('activities.resend', $activity))->assertSessionHas('error');

    Queue::assertNothingPushed();
});
