<?php

namespace App\Http\Controllers;

use App\Exports\IncomingLettersExport;
use Carbon\CarbonImmutable;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ReportController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'category' => ['nullable', 'integer', 'exists:letter_categories,id'],
            'administrative_status' => ['nullable', 'string', 'max:30'],
            'follow_up_status' => ['nullable', 'string', 'max:30'],
            'source' => ['nullable', 'in:manual,portal'],
            'received_from' => ['nullable', 'date'],
            'received_to' => ['nullable', 'date', 'after_or_equal:received_from'],
        ]);

        /** @var \Closure(Builder): Builder $applyFilters */
        $applyFilters = function (Builder $query) use ($filters): Builder {
            return $query
                ->when($filters['search'] ?? null, function ($query, $search) {
                    $query->where(function ($query) use ($search) {
                        $query->where('incoming_letters.registration_number', 'like', "%{$search}%")
                            ->orWhere('incoming_letters.letter_number', 'like', "%{$search}%")
                            ->orWhere('incoming_letters.sender_name', 'like', "%{$search}%")
                            ->orWhere('incoming_letters.sender_agency', 'like', "%{$search}%")
                            ->orWhere('incoming_letters.subject', 'like', "%{$search}%");
                    });
                })
                ->when($filters['category'] ?? null, fn ($query, $category) => $query->where('incoming_letters.letter_category_id', $category)
                )
                ->when($filters['administrative_status'] ?? null, fn ($query, $status) => $query->where('incoming_letters.administrative_status', $status)
                )
                ->when($filters['follow_up_status'] ?? null, fn ($query, $status) => $query->where('incoming_letters.follow_up_status', $status)
                )
                ->when($filters['source'] ?? null, fn ($query, $source) => $query->where('incoming_letters.source', $source)
                )
                ->when($filters['received_from'] ?? null, fn ($query, $date) => $query->whereDate('incoming_letters.received_at', '>=', $date)
                )
                ->when($filters['received_to'] ?? null, fn ($query, $date) => $query->whereDate('incoming_letters.received_at', '<=', $date)
                );
        };

        $statsQuery = $applyFilters(DB::table('incoming_letters'));

        $stats = [
            'total' => (clone $statsQuery)->count(),
            'pending_review' => (clone $statsQuery)
                ->where('administrative_status', 'menunggu_verifikasi')
                ->count(),
            'forwarded' => (clone $statsQuery)
                ->whereIn('follow_up_status', ['sudah_diteruskan', 'sedang_diproses', 'selesai'])
                ->count(),
            'in_progress' => (clone $statsQuery)
                ->where('follow_up_status', 'sedang_diproses')
                ->count(),
            'completed' => (clone $statsQuery)
                ->where('follow_up_status', 'selesai')
                ->count(),
        ];

        $chartStart = isset($filters['received_from'])
            ? CarbonImmutable::parse($filters['received_from'])->startOfMonth()
            : (isset($filters['received_to'])
                ? CarbonImmutable::parse($filters['received_to'])->startOfMonth()->subMonths(11)
                : CarbonImmutable::now(config('app.timezone'))->startOfMonth()->subMonths(11));

        $chartEnd = isset($filters['received_to'])
            ? CarbonImmutable::parse($filters['received_to'])->endOfMonth()
            : CarbonImmutable::now(config('app.timezone'))->endOfMonth();

        if ($chartStart->greaterThan($chartEnd)) {
            $chartEnd = $chartStart->endOfMonth();
        }

        $monthExpression = DB::connection()->getDriverName() === 'sqlite'
            ? "strftime('%Y-%m', incoming_letters.received_at)"
            : "DATE_FORMAT(incoming_letters.received_at, '%Y-%m')";

        $monthlyRows = $applyFilters(DB::table('incoming_letters'))
            ->whereBetween('incoming_letters.received_at', [$chartStart, $chartEnd])
            ->selectRaw("{$monthExpression} as month, COUNT(*) as total")
            ->groupBy('month')
            ->orderBy('month')
            ->pluck('total', 'month');

        $monthlyStats = collect();

        for (
            $month = $chartStart;
            $month->lessThanOrEqualTo($chartEnd);
            $month = $month->addMonth()
        ) {
            $monthKey = $month->format('Y-m');

            $monthlyStats->push([
                'month' => $monthKey,
                'total' => (int) ($monthlyRows[$monthKey] ?? 0),
            ]);
        }

        $categoryStats = $applyFilters(DB::table('incoming_letters'))
            ->leftJoin(
                'letter_categories',
                'incoming_letters.letter_category_id',
                '=',
                'letter_categories.id'
            )
            ->selectRaw("COALESCE(letter_categories.name, 'Tidak berkategori') as category, COUNT(*) as total")
            ->groupBy('letter_categories.name')
            ->orderByDesc('total')
            ->get();

        $sourceStats = $applyFilters(DB::table('incoming_letters'))
            ->selectRaw('source, COUNT(*) as total')
            ->groupBy('source')
            ->orderByDesc('total')
            ->get();

        $letters = $applyFilters(DB::table('incoming_letters')
            ->leftJoin(
                'letter_categories',
                'incoming_letters.letter_category_id',
                '=',
                'letter_categories.id'
            ))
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
            ->orderByDesc('incoming_letters.received_at')
            ->paginate(10)
            ->withQueryString();

        $categories = DB::table('letter_categories')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name']);

        return Inertia::render('reports/index', [
            'stats' => $stats,
            'monthlyStats' => $monthlyStats,
            'categoryStats' => $categoryStats,
            'sourceStats' => $sourceStats,
            'letters' => $letters,
            'categories' => $categories,
            'filters' => $filters,
        ]);
    }

    public function export(Request $request): BinaryFileResponse
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'category' => ['nullable', 'integer', 'exists:letter_categories,id'],
            'administrative_status' => ['nullable', 'string', 'max:30'],
            'follow_up_status' => ['nullable', 'string', 'max:30'],
            'source' => ['nullable', 'in:manual,portal'],
            'received_from' => ['nullable', 'date'],
            'received_to' => ['nullable', 'date', 'after_or_equal:received_from'],
        ]);

        return Excel::download(
            new IncomingLettersExport($filters),
            'laporan-surat-masuk-'.now()->format('Y-m-d-His').'.xlsx'
        );
    }
}
