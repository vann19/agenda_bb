<?php

use App\Models\Employee;
use App\Models\User;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    config([
        'services.whatsapp_provider' => 'waha',
        'services.waha.url' => 'http://waha.test',
        'services.waha.api_key' => 'test-key',
        'services.waha.session' => 'sekretaris',
    ]);
});

it('sends a WhatsApp message to an active employee', function () {
    Http::fake([
        '*/api/contacts/check-exists*' => Http::response(['numberExists' => true, 'chatId' => '628123456789@c.us'], 200),
        '*/api/sendText' => Http::response(['ok' => true], 201),
    ]);
    $user = User::factory()->create();
    $employee = Employee::factory()->create(['nomor_whatsapp' => '628123456789', 'is_active' => true]);

    $response = $this->actingAs($user)->post(route('employees.messages.store', $employee), [
        'pesan' => 'Halo pegawai',
    ]);

    $response->assertRedirect();
    $response->assertSessionHas('success');

    Http::assertSent(fn ($request) => $request->url() === 'http://waha.test/api/sendText'
        && $request['chatId'] === '628123456789@c.us'
        && $request['text'] === 'Halo pegawai'
        && $request['session'] === 'sekretaris'
        && $request->hasHeader('X-Api-Key', 'test-key'));
});

it('reports a failure when the WhatsApp provider rejects the message', function () {
    Http::fake(['*' => Http::response(['error' => 'not found'], 500)]);
    $user = User::factory()->create();
    $employee = Employee::factory()->create(['is_active' => true]);

    $response = $this->actingAs($user)->post(route('employees.messages.store', $employee), [
        'pesan' => 'Halo pegawai',
    ]);

    $response->assertRedirect();
    $response->assertSessionHas('error');
});

it('does not send to an inactive employee', function () {
    Http::fake();
    $user = User::factory()->create();
    $employee = Employee::factory()->create(['is_active' => false]);

    $response = $this->actingAs($user)->post(route('employees.messages.store', $employee), [
        'pesan' => 'Halo pegawai',
    ]);

    $response->assertRedirect();
    $response->assertSessionHas('error');
    Http::assertNothingSent();
});

it('requires a message', function () {
    Http::fake();
    $user = User::factory()->create();
    $employee = Employee::factory()->create(['is_active' => true]);

    $this->actingAs($user)
        ->post(route('employees.messages.store', $employee), ['pesan' => ''])
        ->assertSessionHasErrors('pesan');

    Http::assertNothingSent();
});

it('requires authentication', function () {
    Http::fake();
    $employee = Employee::factory()->create();

    $this->post(route('employees.messages.store', $employee), ['pesan' => 'Halo'])
        ->assertRedirect(route('login'));

    Http::assertNothingSent();
});
