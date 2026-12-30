<?php

namespace App\Http\Controllers;

use App\Exports\IncomingLettersExport;
use App\Jobs\SendLetterWhatsApp;
use App\Models\IncomingLetter;
use App\Models\LetterNotification;
use App\Models\LetterStatusHistory;
use App\Services\LetterNotificationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class IncomingLetterController extends Controller
{
    /**
     * Menampilkan daftar surat masuk.
     */
    public function index(Request $request): Response
    {
        $letters = DB::table('incoming_letters')
            ->leftJoin(
                'letter_categories',
                'incoming_letters.letter_category_id',
                '=',
                'letter_categories.id'
            )
            ->select([
                'incoming_letters.id',
                'incoming_letters.registration_number',
                'incoming_letters.tracking_code',
                'incoming_letters.letter_number',
                'incoming_letters.received_at',
                'incoming_letters.sender_name',
                'incoming_letters.sender_agency',
                'incoming_letters.subject',
                'incoming_letters.administrative_status',
                'incoming_letters.follow_up_status',
                'incoming_letters.source',
                'letter_categories.name as category_name',
            ])
            ->when($request->search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('incoming_letters.registration_number', 'like', "%{$search}%")
                        ->orWhere('incoming_letters.letter_number', 'like', "%{$search}%")
                        ->orWhere('incoming_letters.sender_name', 'like', "%{$search}%")
                        ->orWhere('incoming_letters.sender_agency', 'like', "%{$search}%")
                        ->orWhere('incoming_letters.subject', 'like', "%{$search}%");
                });
            })
            ->when($request->category, function ($query, $category) {
                $query->where('incoming_letters.letter_category_id', $category);
            })
            ->when($request->administrative_status, function ($query, $status) {
                $query->where('incoming_letters.administrative_status', $status);
            })
            ->when($request->follow_up_status, function ($query, $status) {
                $query->where('incoming_letters.follow_up_status', $status);
            })
            ->when($request->source, function ($query, $source) {
                $query->where('incoming_letters.source', $source);
            })
            ->when($request->filled('received_from'), function ($query) use ($request) {
                $query->whereDate(
                    'incoming_letters.received_at',
                    '>=',
                    $request->received_from
                );
            })
            ->when($request->filled('received_to'), function ($query) use ($request) {
                $query->whereDate(
                    'incoming_letters.received_at',
                    '<=',
                    $request->received_to
                );
            })
            ->orderByDesc('incoming_letters.received_at')
            ->paginate(10)
            ->withQueryString();

        $categories = DB::table('letter_categories')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name']);

        return Inertia::render('incoming-letters/index', [
            'letters' => $letters,
            'categories' => $categories,
            'filters' => $request->only([
                'search',
                'category',
                'administrative_status',
                'follow_up_status',
                'source',
                'received_from',
                'received_to',
            ]),
        ]);
    }

    /**
     * Menampilkan arsip surat yang sudah selesai.
     */
    public function archiveIndex(Request $request): Response
    {
        $letters = DB::table('incoming_letters')
            ->leftJoin(
                'letter_categories',
                'incoming_letters.letter_category_id',
                '=',
                'letter_categories.id'
            )
            ->select([
                'incoming_letters.id',
                'incoming_letters.registration_number',
                'incoming_letters.letter_number',
                'incoming_letters.received_at',
                'incoming_letters.sender_name',
                'incoming_letters.sender_agency',
                'incoming_letters.subject',
                'incoming_letters.administrative_status',
                'incoming_letters.follow_up_status',
                'incoming_letters.source',
                'letter_categories.name as category_name',
            ])
            ->where('incoming_letters.follow_up_status', 'selesai')

            // Pencarian
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->search;

                $query->where(function ($q) use ($search) {
                    $q->where('incoming_letters.registration_number', 'like', "%{$search}%")
                        ->orWhere('incoming_letters.letter_number', 'like', "%{$search}%")
                        ->orWhere('incoming_letters.sender_name', 'like', "%{$search}%")
                        ->orWhere('incoming_letters.sender_agency', 'like', "%{$search}%")
                        ->orWhere('incoming_letters.subject', 'like', "%{$search}%");
                });
            })

            // Filter kategori
            ->when($request->filled('category'), function ($query) use ($request) {
                $query->where(
                    'incoming_letters.letter_category_id',
                    $request->category
                );
            })

            // Filter status administrasi
            ->when($request->filled('administrative_status'), function ($query) use ($request) {
                $query->where(
                    'incoming_letters.administrative_status',
                    $request->administrative_status
                );
            })

            // Filter tanggal awal
            ->when($request->filled('received_from'), function ($query) use ($request) {
                $query->whereDate(
                    'incoming_letters.received_at',
                    '>=',
                    $request->received_from
                );
            })

            // Filter tanggal akhir
            ->when($request->filled('received_to'), function ($query) use ($request) {
                $query->whereDate(
                    'incoming_letters.received_at',
                    '<=',
                    $request->received_to
                );
            })

            ->orderByDesc('incoming_letters.received_at')
            ->paginate(10)
            ->withQueryString();

        $categories = DB::table('letter_categories')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name']);

        return Inertia::render('incoming-letters/archive', [
            'letters' => $letters,
            'categories' => $categories,
            'filters' => $request->only([
                'search',
                'category',
                'administrative_status',
                'received_from',
                'received_to',
            ]),
        ]);
    }

    /**
     * Menampilkan form input surat manual.
     */
    public function create(): Response
    {
        $categories = DB::table('letter_categories')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name']);

        return Inertia::render('incoming-letters/create', [
            'categories' => $categories,
        ]);
    }

    /**
     * Menyimpan surat masuk secara manual.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'letter_number' => ['nullable', 'string', 'max:100'],
            'sender_name' => ['required', 'string', 'max:150'],
            'sender_agency' => ['nullable', 'string', 'max:200'],
            'sender_phone' => ['nullable', 'string', 'max:30'],
            'subject' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'letter_category_id' => [
                'required',
                'integer',
                'exists:letter_categories,id',
            ],
            'notes' => ['nullable', 'string'],
            'attachment' => [
                'nullable',
                'file',
                'mimes:pdf,jpg,jpeg,png',
                'max:10240',
            ],
        ]);

        $file = $request->file('attachment');
        $filePath = null;

        if ($file) {
            $filePath = $file->store('incoming-letters', 'local');
        }

        try {
            DB::transaction(function () use (
                $validated,
                $request,
                $file,
                $filePath
            ) {
                $year = (int) now()->format('Y');
                $prefix = "SM/{$year}/";

                DB::table('letter_registration_sequences')->insertOrIgnore([
                    'year' => $year,
                    'last_number' => 0,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                $sequence = DB::table('letter_registration_sequences')
                    ->where('year', $year)
                    ->lockForUpdate()
                    ->first();

                if (! $sequence) {
                    throw new \RuntimeException(
                        'Sequence nomor registrasi tidak ditemukan.'
                    );
                }

                $nextNumber = $sequence->last_number + 1;

                DB::table('letter_registration_sequences')
                    ->where('year', $year)
                    ->update([
                        'last_number' => $nextNumber,
                        'updated_at' => now(),
                    ]);

                $registrationNumber = $prefix.str_pad(
                    (string) $nextNumber,
                    4,
                    '0',
                    STR_PAD_LEFT
                );

                $letterId = DB::table('incoming_letters')->insertGetId([
                    'registration_number' => $registrationNumber,
                    'tracking_code' => Str::random(64),
                    'letter_number' => $validated['letter_number'] ?? null,
                    'received_at' => now(),
                    'sender_name' => $validated['sender_name'],
                    'sender_agency' => $validated['sender_agency'] ?? null,
                    'sender_phone' => $validated['sender_phone'] ?? null,
                    'notification_consent' => false,
                    'subject' => $validated['subject'],
                    'description' => $validated['description'] ?? null,
                    'letter_category_id' => $validated['letter_category_id'],
                    'source' => 'manual',
                    'administrative_status' => 'baru_diterima',
                    'follow_up_status' => 'belum_diteruskan',
                    'created_by' => $request->user()->id,
                    'notes' => $validated['notes'] ?? null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                if ($file && $filePath) {
                    DB::table('letter_attachments')->insert([
                        'incoming_letter_id' => $letterId,
                        'original_name' => $file->getClientOriginalName(),
                        'file_path' => $filePath,
                        'mime_type' => $file->getMimeType(),
                        'file_size' => $file->getSize(),
                        'document_type' => 'letter',
                        'uploaded_by' => $request->user()->id,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            });
        } catch (\Throwable $exception) {
            if ($filePath) {
                Storage::disk('local')->delete($filePath);
            }

            throw $exception;
        }

        return redirect()
            ->route('incoming-letters.index')
            ->with('success', 'Surat masuk berhasil ditambahkan.');
    }

    public function show(int $id): Response
    {
        $letter = DB::table('incoming_letters')
            ->leftJoin(
                'letter_categories',
                'incoming_letters.letter_category_id',
                '=',
                'letter_categories.id'
            )
            ->leftJoin(
                'users as creator',
                'incoming_letters.created_by',
                '=',
                'creator.id'
            )
            ->leftJoin(
                'users as verifier',
                'incoming_letters.verified_by',
                '=',
                'verifier.id'
            )
            ->where('incoming_letters.id', $id)
            ->select([
                'incoming_letters.id',
                'incoming_letters.registration_number',
                'incoming_letters.letter_number',
                'incoming_letters.received_at',
                'incoming_letters.sender_name',
                'incoming_letters.sender_agency',
                'incoming_letters.sender_phone',
                'incoming_letters.notification_consent',
                'incoming_letters.subject',
                'incoming_letters.description',
                'incoming_letters.letter_category_id',
                'incoming_letters.source',
                'incoming_letters.administrative_status',
                'incoming_letters.follow_up_status',
                'incoming_letters.verified_by',
                'incoming_letters.verified_at',
                'incoming_letters.created_by',
                'incoming_letters.notes',
                'incoming_letters.created_at',
                'incoming_letters.updated_at',
                'letter_categories.name as category_name',
                'creator.name as creator_name',
                'verifier.name as verifier_name',
            ])
            ->firstOrFail();

        $attachments = DB::table('letter_attachments')
            ->where('incoming_letter_id', $id)
            ->orderBy('id')
            ->get();

        $forwardings = DB::table('letter_forwardings')
            ->leftJoin(
                'users',
                'letter_forwardings.forwarded_by',
                '=',
                'users.id'
            )
            ->where('letter_forwardings.incoming_letter_id', $id)
            ->select([
                'letter_forwardings.*',
                'users.name as forwarded_by_name',
            ])
            ->orderBy('letter_forwardings.forwarded_at')
            ->get();

        $activityHistories = DB::table('letter_status_histories')
            ->leftJoin(
                'users',
                'letter_status_histories.changed_by',
                '=',
                'users.id'
            )
            ->where('letter_status_histories.incoming_letter_id', $id)
            ->select([
                'letter_status_histories.*',
                'users.name as changed_by_name',
            ])
            ->orderBy('letter_status_histories.created_at')
            ->get();

        $notifications = collect();

        if (in_array(auth()->user()->role, ['admin', 'sekretariat'], true)) {
            $notifications = DB::table('letter_notifications')
                ->where('incoming_letter_id', $id)
                ->orderBy('id')
                ->get([
                    'id',
                    'parent_notification_id',
                    'phone_number',
                    'message',
                    'type',
                    'provider',
                    'status',
                    'response',
                    'sent_at',
                    'created_at',
                ]);

            $latestAttempts = $notifications
                ->groupBy(
                    fn ($notification): int => (int) (
                        $notification->parent_notification_id ?? $notification->id
                    )
                )
                ->map(
                    fn ($attempts) => $attempts->sortByDesc('id')->first()
                );

            $notifications = $notifications->map(
                function ($notification) use ($latestAttempts, $letter) {
                    $rootId = $notification->parent_notification_id
                        ?? $notification->id;

                    $latestAttempt = $latestAttempts->get($rootId);

                    $notification->can_resend =
                        (bool) $letter->notification_consent
                        && ! empty($letter->sender_phone)
                        && $latestAttempt->status === 'gagal'
                        && in_array(
                            $notification->id,
                            [$rootId, $latestAttempt->id],
                            true
                        );

                    return $notification;
                }
            )->values();
        }

        return Inertia::render('incoming-letters/show', [
            'letter' => $letter,
            'attachments' => $attachments,
            'forwardings' => $forwardings,
            'activityHistories' => $activityHistories,
            'notifications' => $notifications,
        ]);
    }

    public function verify(
        Request $request,
        int $id,
        LetterNotificationService $notificationService
    ): RedirectResponse {
        $validated = $request->validate([
            'administrative_status' => [
                'required',
                'in:terverifikasi,perlu_perbaikan',
            ],
            'notes' => [
                'nullable',
                'string',
            ],
        ]);

        return DB::transaction(function () use (
            $request,
            $validated,
            $id,
            $notificationService
        ) {
            $letter = DB::table('incoming_letters')
                ->where('id', $id)
                ->lockForUpdate()
                ->first();

            if (! $letter) {
                abort(404);
            }

            if ($letter->follow_up_status !== 'belum_diteruskan') {
                return back()->withErrors([
                    'administrative_status' => 'Surat tidak dapat diverifikasi karena sudah diteruskan.',
                ]);
            }

            if (! in_array($letter->administrative_status, [
                'baru_diterima',
                'menunggu_verifikasi',
                'perlu_perbaikan',
            ], true)) {
                return back()->withErrors([
                    'administrative_status' => 'Status surat tidak memungkinkan untuk diverifikasi.',
                ]);
            }

            $newStatus = $validated['administrative_status'];
            $now = now();

            DB::table('incoming_letters')
                ->where('id', $id)
                ->update([
                    'administrative_status' => $newStatus,
                    'verified_by' => $newStatus === 'terverifikasi'
                        ? $request->user()->id
                        : null,
                    'verified_at' => $newStatus === 'terverifikasi'
                        ? $now
                        : null,
                    'notes' => $validated['notes'] ?? $letter->notes,
                    'updated_at' => $now,
                ]);

            $historyId = DB::table('letter_status_histories')->insertGetId([
                'incoming_letter_id' => $id,
                'changed_by' => $request->user()->id,
                'status_type' => 'administrative',
                'old_status' => $letter->administrative_status,
                'new_status' => $newStatus,
                'notes' => $validated['notes'] ?? null,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $updatedLetter = IncomingLetter::findOrFail($id);
            $history = LetterStatusHistory::findOrFail($historyId);

            $notificationService->notifyStatusChange(
                $updatedLetter,
                $history
            );

            return back()->with(
                'success',
                $newStatus === 'terverifikasi'
                    ? 'Surat berhasil diverifikasi.'
                    : 'Surat dikembalikan untuk diperbaiki.'
            );
        });
    }

    public function forward(
        Request $request,
        int $id,
        LetterNotificationService $notificationService
    ): RedirectResponse {
        $validated = $request->validate([
            'recipient' => [
                'required',
                'string',
                'max:150',
            ],
            'notes' => [
                'nullable',
                'string',
            ],
        ]);

        return DB::transaction(function () use (
            $request,
            $validated,
            $id,
            $notificationService
        ) {
            $letter = DB::table('incoming_letters')
                ->where('id', $id)
                ->lockForUpdate()
                ->first();

            if (! $letter) {
                abort(404);
            }

            if ($letter->administrative_status !== 'terverifikasi') {
                return back()->withErrors([
                    'recipient' => 'Surat harus diverifikasi sebelum diteruskan.',
                ]);
            }

            if ($letter->follow_up_status !== 'belum_diteruskan') {
                return back()->withErrors([
                    'recipient' => 'Surat sudah pernah diteruskan.',
                ]);
            }

            $now = now();

            DB::table('letter_forwardings')->insert([
                'incoming_letter_id' => $id,
                'forwarded_by' => $request->user()->id,
                'forwarded_at' => $now,
                'recipient' => $validated['recipient'],
                'notes' => $validated['notes'] ?? null,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            DB::table('incoming_letters')
                ->where('id', $id)
                ->update([
                    'follow_up_status' => 'sudah_diteruskan',
                    'updated_at' => $now,
                ]);

            $historyId = DB::table('letter_status_histories')->insertGetId([
                'incoming_letter_id' => $id,
                'changed_by' => $request->user()->id,
                'status_type' => 'follow_up',
                'old_status' => $letter->follow_up_status,
                'new_status' => 'sudah_diteruskan',
                'notes' => $validated['notes'] ?? null,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $updatedLetter = IncomingLetter::findOrFail($id);
            $history = LetterStatusHistory::findOrFail($historyId);

            $notificationService->notifyStatusChange(
                $updatedLetter,
                $history
            );

            return back()->with(
                'success',
                'Surat berhasil diteruskan kepada '.$validated['recipient'].'.'
            );
        });
    }

    public function updateFollowUpStatus(
        Request $request,
        int $id,
        LetterNotificationService $notificationService
    ): RedirectResponse {
        $validated = $request->validate([
            'follow_up_status' => [
                'required',
                'in:sedang_diproses,selesai',
            ],
            'notes' => [
                'nullable',
                'string',
            ],
        ]);

        return DB::transaction(function () use (
            $request,
            $validated,
            $id,
            $notificationService
        ) {
            $letter = DB::table('incoming_letters')
                ->where('id', $id)
                ->lockForUpdate()
                ->first();

            if (! $letter) {
                abort(404);
            }

            $allowedTransitions = [
                'sudah_diteruskan' => [
                    'sedang_diproses',
                    'selesai',
                ],
                'sedang_diproses' => [
                    'selesai',
                ],
            ];

            $currentStatus = $letter->follow_up_status;
            $newStatus = $validated['follow_up_status'];

            if (! in_array(
                $newStatus,
                $allowedTransitions[$currentStatus] ?? [],
                true
            )) {
                return back()->withErrors([
                    'follow_up_status' => 'Perubahan status tindak lanjut tidak diperbolehkan.',
                ]);
            }

            $now = now();

            DB::table('incoming_letters')
                ->where('id', $id)
                ->update([
                    'follow_up_status' => $newStatus,
                    'updated_at' => $now,
                ]);

            $historyId = DB::table('letter_status_histories')->insertGetId([
                'incoming_letter_id' => $id,
                'changed_by' => $request->user()->id,
                'status_type' => 'follow_up',
                'old_status' => $currentStatus,
                'new_status' => $newStatus,
                'notes' => $validated['notes'] ?? null,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $updatedLetter = IncomingLetter::findOrFail($id);
            $history = LetterStatusHistory::findOrFail($historyId);

            $notificationService->notifyStatusChange(
                $updatedLetter,
                $history
            );

            return back()->with(
                'success',
                $newStatus === 'selesai'
                    ? 'Tindak lanjut surat berhasil diselesaikan.'
                    : 'Status surat berhasil diperbarui menjadi sedang diproses.'
            );
        });
    }

    public function resendNotification(int $notification): RedirectResponse
    {
        $selectedNotification = LetterNotification::findOrFail($notification);

        $rootId = $selectedNotification->parent_notification_id
            ?? $selectedNotification->id;

        return DB::transaction(function () use (
            $selectedNotification,
            $rootId
        ) {
            $originalNotification = LetterNotification::query()
                ->lockForUpdate()
                ->findOrFail($rootId);

            $latestAttempt = $originalNotification->resendAttempts()
                ->latest('id')
                ->first();

            $latestNotification = $latestAttempt ?? $originalNotification;

            if (
                ! in_array(
                    $selectedNotification->id,
                    [$originalNotification->id, $latestNotification->id],
                    true
                )
                || $latestNotification->status !== 'gagal'
            ) {
                return back()->withErrors([
                    'notification' => 'Hanya percobaan pengiriman terakhir yang gagal yang dapat dikirim ulang.',
                ]);
            }

            $letter = $originalNotification->incomingLetter;

            if (! $letter || ! $letter->notification_consent) {
                return back()->withErrors([
                    'notification' => 'Persetujuan notifikasi dari pengirim tidak tersedia.',
                ]);
            }

            $resendNotification = LetterNotification::create([
                'incoming_letter_id' => $originalNotification->incoming_letter_id,
                'letter_status_history_id' => null,
                'parent_notification_id' => $originalNotification->id,
                'phone_number' => $originalNotification->phone_number,
                'message' => $originalNotification->message,
                'type' => 'manual_resend',
                'provider' => config('services.whatsapp_provider', 'log'),
                'status' => 'menunggu',
            ]);

            SendLetterWhatsApp::dispatch($resendNotification->id)->afterCommit();

            return back()->with(
                'success',
                'Notifikasi berhasil dimasukkan kembali ke antrean pengiriman.'
            );
        });
    }

    public function downloadAttachment(int $id): StreamedResponse
    {
        $attachment = DB::table('letter_attachments')
            ->where('id', $id)
            ->first();

        if (! $attachment) {
            abort(404, 'Lampiran tidak ditemukan.');
        }

        if (! Storage::disk('local')->exists($attachment->file_path)) {
            abort(404, 'File lampiran tidak ditemukan.');
        }

        return Storage::disk('local')->download(
            $attachment->file_path,
            $attachment->original_name
        );
    }

    public function export(Request $request): BinaryFileResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'category' => ['nullable', 'integer', 'exists:letter_categories,id'],
            'administrative_status' => [
                'nullable',
                'in:baru_diterima,menunggu_verifikasi,terverifikasi,perlu_perbaikan',
            ],
            'follow_up_status' => [
                'nullable',
                'in:belum_diteruskan,sudah_diteruskan,sedang_diproses,selesai',
            ],
            'source' => ['nullable', 'in:manual,portal'],
            'received_from' => ['nullable', 'date'],
            'received_to' => [
                'nullable',
                'date',
                'after_or_equal:received_from',
            ],
        ]);

        return Excel::download(
            new IncomingLettersExport($validated),
            'data-surat-masuk-'.now()->format('Ymd-His').'.xlsx'
        );
    }
}
