<?php

namespace App\Http\Controllers;

use App\Models\Activity;
use App\Models\IncomingLetter;
use Carbon\CarbonImmutable as Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * @return array{0: Carbon, 1: Carbon}
     */
    private function periodRange(string $period): array
    {
        return match ($period) {
            'minggu_ini' => [now()->startOfWeek(), now()->endOfWeek()],
            'tahun_ini' => [now()->startOfYear(), now()->endOfYear()],
            default => [now()->startOfMonth(), now()->endOfMonth()],
        };
    }

    /**
     * @return array<int, array<int|string, int>>
     */
    private function weeklyTotals(Carbon $from, Carbon $to): array
    {
        $weeks = [];
        $cursor = $from->copy()->startOfWeek();
        $index = 1;

        while ($cursor <= $to && $index <= 6) {
            $start = $cursor->copy()->startOfWeek();
            $end = $cursor->copy()->endOfWeek();

            $weeks[(string) $index] = Activity::query()
                ->whereBetween('waktu_kegiatan', [$start, $end])
                ->select('kategori', DB::raw('count(*) as total'))
                ->groupBy('kategori')
                ->pluck('total', 'kategori')
                ->map(fn ($total): int => (int) $total)
                ->all();

            $cursor = $cursor->copy()->addWeek();
            $index++;
        }

        return $weeks;
    }

    /**
     * @return array<int, array<int|string, int>>
     */
    private function weeklyLetterTotals(Carbon $from, Carbon $to): array
    {
        $weeks = [];
        $cursor = $from->copy()->startOfWeek();
        $index = 1;

        while ($cursor <= $to && $index <= 6) {
            $start = $cursor->copy()->startOfWeek();
            $end = $cursor->copy()->endOfWeek();

            $weeks[(string) $index] = IncomingLetter::query()
                ->whereBetween('received_at', [$start, $end])
                ->select('follow_up_status', DB::raw('count(*) as total'))
                ->groupBy('follow_up_status')
                ->pluck('total', 'follow_up_status')
                ->map(fn ($total): int => (int) $total)
                ->all();

            $cursor = $cursor->copy()->addWeek();
            $index++;
        }

        return $weeks;
    }

    public function __invoke(Request $request): Response
    {
        $period = $request->string('periode', 'bulan_ini')->toString();
        [$from, $to] = $this->periodRange($period);

        $base = Activity::query()->whereBetween('waktu_kegiatan', [$from, $to]);

        $letterBase = IncomingLetter::query()
            ->whereBetween('received_at', [$from, $to]);

        $letterSummary = [
            'total' => (clone $letterBase)->count(),

            'pending_verification' => (clone $letterBase)
                ->where('administrative_status', 'menunggu_verifikasi')
                ->count(),

            'in_progress' => (clone $letterBase)
                ->where('follow_up_status', 'sedang_diproses')
                ->count(),

            'completed' => (clone $letterBase)
                ->where('follow_up_status', 'selesai')
                ->count(),
        ];

        $categoryCounts = (clone $base)
            ->select('kategori', DB::raw('count(*) as total'))
            ->groupBy('kategori')
            ->pluck('total', 'kategori');

        $activities = (clone $base)
            ->with(['employees', 'recipients'])
            ->when($request->kategori, fn ($query, $kategori) => $query->where('kategori', $kategori))
            ->when($request->q, fn ($query, $q) => $query->where(fn ($inner) => $inner
                ->where('nama_kegiatan', 'like', "%{$q}%")
                ->orWhere('tempat', 'like', "%{$q}%")))
            ->when($request->dari, fn ($query, $dari) => $query->whereDate('waktu_kegiatan', '>=', $dari))
            ->when($request->sampai, fn ($query, $sampai) => $query->whereDate('waktu_kegiatan', '<=', $sampai))
            ->latest('waktu_kegiatan')
            ->paginate(5)
            ->withQueryString();

        $latestLetters = IncomingLetter::query()
            ->latest('received_at')
            ->limit(5)
            ->get([
                'id',
                'registration_number',
                'sender_name',
                'subject',
                'received_at',
                'administrative_status',
                'follow_up_status',
            ])
            ->map(fn (IncomingLetter $letter) => [
                'id' => $letter->id,
                'registration_number' => $letter->registration_number,
                'sender_name' => $letter->sender_name,
                'subject' => $letter->subject,
                'received_at' => $letter->received_at?->format('d/m/Y H:i'),
                'administrative_status' => $letter->administrative_status,
                'follow_up_status' => $letter->follow_up_status,
            ]);

        return Inertia::render('welcome', [
            'dashboard' => [
                'period' => $period,
                'summary' => [
                    'total' => (clone $base)->count(),
                    'categories' => $categoryCounts,
                ],
                'letters' => [
                    'summary' => $letterSummary,
                    'weekly' => $this->weeklyLetterTotals($from, $to),
                ],
                'weekly' => $this->weeklyTotals($from, $to),
                'activities' => $activities->through(fn (Activity $activity) => [
                    'id' => $activity->id,
                    'category' => $activity->kategori,
                    'category_label' => $activity->kategori_label,
                    'name' => $activity->nama_kegiatan,
                    'place' => $activity->tempat,
                    'date' => $activity->waktu_kegiatan_label,
                    'employees' => $activity->employees->count(),
                    'status' => $activity->status_wa,
                ]),
                'latest_letters' => $latestLetters,
            ],
        ]);
    }
}
