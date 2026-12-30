<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreActivityRequest;
use App\Http\Requests\UpdateActivityRequest;
use App\Jobs\SendActivityWhatsApp;
use App\Models\Activity;
use App\Models\ActivityRecipient;
use App\Models\Employee;
use App\Models\WhatsappLog;
use App\Services\MessageFormatter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ActivityController extends Controller
{
    public function index(): Response
    {
        $activities = Activity::with(['employees', 'recipients'])->latest('waktu_kegiatan')->paginate(10)->withQueryString();

        return Inertia::render('welcome', ['activityPage' => ['activities' => $activities->through(fn (Activity $a) => $this->activity($a))]]);
    }

    public function create(): Response
    {
        return Inertia::render('welcome', [
            'formPage' => [
                'employees' => Employee::query()
                    ->where('is_active', true)
                    ->orderBy('nama')
                    ->get(['id', 'nama', 'jabatan', 'nomor_whatsapp'])
                    ->map(fn (Employee $employee) => [
                        'id' => $employee->id,
                        'name' => $employee->nama,
                        'job' => $employee->jabatan,
                        'phone' => $employee->nomor_whatsapp,
                        'active' => $employee->is_active,
                    ]),
            ],
        ]);
    }

    public function store(StoreActivityRequest $request): RedirectResponse
    {
        $activity = DB::transaction(function () use ($request) {
            $activity = Activity::create([...$request->safe()->except('employee_ids'), 'created_by' => $request->user()->id]);
            $activity->employees()->attach($request->validated('employee_ids'));

            return $activity;
        });

        $this->queueMessages($activity);

        return to_route('activities.result', $activity)->with('success', 'Kegiatan berhasil disimpan.');
    }

    public function show(Activity $activity): Response
    {
        $activity->load(['employees', 'recipients.employee', 'creator']);

        return Inertia::render('welcome', ['detailPage' => $this->activity($activity, true)]);
    }

    public function edit(Activity $activity): Response
    {
        return Inertia::render('welcome', [
            'editPage' => [
                'activity' => $this->activity($activity, true),
                'employees' => Employee::query()
                    ->where('is_active', true)
                    ->orderBy('nama')
                    ->get(['id', 'nama', 'jabatan', 'nomor_whatsapp'])
                    ->map(fn (Employee $employee) => [
                        'id' => $employee->id,
                        'name' => $employee->nama,
                        'job' => $employee->jabatan,
                        'phone' => $employee->nomor_whatsapp,
                        'active' => $employee->is_active,
                    ]),
            ],
        ]);
    }

    public function update(UpdateActivityRequest $request, Activity $activity): RedirectResponse
    {
        DB::transaction(function () use ($request, $activity) {
            $activity->update([...$request->safe()->except('employee_ids')]);
            $activity->employees()->sync($request->validated('employee_ids'));
        });

        return to_route('activities.show', $activity)->with('success', 'Kegiatan berhasil diperbarui.');
    }

    public function destroy(Activity $activity): RedirectResponse
    {
        $activity->delete();

        return to_route('activities.index')->with('success', 'Kegiatan berhasil dihapus.');
    }

    public function resend(Activity $activity, ?int $recipient = null): RedirectResponse
    {
        $ids = $activity->recipients()
            ->when($recipient, fn ($query) => $query->whereKey($recipient))
            ->when(! $recipient, fn ($query) => $query->whereIn('status_wa', ['gagal', 'menunggu']))
            ->pluck('id')
            ->all();

        if ($ids === []) {
            return back()->with('error', 'Tidak ada penerima yang perlu dikirim ulang.');
        }

        $this->queueMessages($activity, $ids);

        return back()->with('success', 'Pesan dijadwalkan untuk dikirim ulang ke '.count($ids).' pegawai.');
    }

    /**
     * Catat status awal tiap penerima, lalu jadwalkan pengiriman berurutan
     * dengan jeda agar tidak menabrak batas rate WhatsApp.
     *
     * @param  array<int, int>|null  $recipientIds
     */
    private function queueMessages(Activity $activity, ?array $recipientIds = null): void
    {
        $delaySeconds = max(5, min(10, (int) config('services.waha.send_delay_seconds', 7)));

        $activity->loadMissing('recipients.employee');

        /** @var Collection<int, ActivityRecipient> $recipients */
        $recipients = $activity->recipients
            ->when($recipientIds !== null, fn ($items) => $items->whereIn('id', $recipientIds))
            ->values();

        $message = app(MessageFormatter::class)->format($activity);

        try {
            $recipients->each(function (ActivityRecipient $recipient, int $index) use ($message, $delaySeconds) {
                WhatsappLog::updateOrCreate(
                    ['activity_id' => $recipient->activity_id, 'employee_id' => $recipient->employee_id],
                    ['nomor_tujuan' => (string) $recipient->employee?->nomor_whatsapp, 'isi_pesan' => $message, 'status' => 'menunggu', 'response' => null, 'sent_at' => null],
                );

                SendActivityWhatsApp::dispatch($recipient->id)->delay(now()->addSeconds($index * $delaySeconds + 1));
            });
        } catch (Throwable $exception) {
            report($exception);
        }
    }

    public function result(Activity $activity): Response
    {
        $activity->load(['recipients.employee']);

        return Inertia::render('welcome', ['resultPage' => $this->activity($activity, true)]);
    }

    /**
     * @return array<string, mixed>
     */
    private function activity(Activity $a, bool $detail = false): array
    {
        $a->loadMissing(['employees', 'recipients.employee']);

        return ['id' => $a->id, 'category' => $a->kategori, 'category_label' => $a->kategori_label, 'name' => $a->nama_kegiatan, 'place' => $a->tempat, 'date' => $a->waktu_kegiatan_label, 'notes' => $a->catatan, 'employees' => $a->employees->count(), 'status' => $a->recipients->every(fn ($r) => $r->status_wa === 'terkirim') ? 'terkirim' : ($a->recipients->contains('status_wa', 'gagal') ? 'gagal' : 'menunggu'), 'recipients' => $detail ? $a->recipients->map(fn ($r) => ['id' => $r->id, 'employee_id' => $r->employee_id, 'name' => $r->employee?->nama, 'phone' => $r->employee?->nomor_whatsapp, 'status' => $r->status_wa])->values() : []];
    }
}
