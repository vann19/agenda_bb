import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import {
    FileSpreadsheet,
    FileText,
    CheckCircle2,
    Clock3,
    Send,
    Activity,
    Search,
    Eye,
} from 'lucide-react';
import type { Auth } from '@/types';

type Stats = {
    total: number;
    pending_review: number;
    forwarded: number;
    in_progress: number;
    completed: number;
};

type MonthlyStat = {
    month: string;
    total: number;
};

type CategoryStat = {
    category: string;
    total: number;
};

type SourceStat = {
    source: string;
    total: number;
};

type Letter = {
    id: number;
    registration_number: string;
    letter_number: string;
    received_at: string;
    sender_name: string;
    sender_agency: string | null;
    subject: string;
    administrative_status: string;
    follow_up_status: string;
    source: string;
    category_name: string | null;
};

type Category = {
    id: number;
    name: string;
};

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type Filters = {
    search?: string;
    category?: string;
    administrative_status?: string;
    follow_up_status?: string;
    source?: string;
    received_from?: string;
    received_to?: string;
};

type PageProps = {
    auth: Auth;
    stats: Stats;
    monthlyStats: MonthlyStat[];
    categoryStats: CategoryStat[];
    sourceStats: SourceStat[];
    letters: {
        data: Letter[];
        links: PaginationLink[];
        current_page: number;
        last_page: number;
        total: number;
    };
    categories: Category[];
    filters: Filters;
};

type DonutItem = {
    name: string;
    total: number;
    color: string;
};

const administrativeLabels: Record<string, string> = {
    baru_diterima: 'Baru diterima',
    menunggu_verifikasi: 'Menunggu verifikasi',
    terverifikasi: 'Terverifikasi',
    perlu_perbaikan: 'Perlu perbaikan',
};

const followUpLabels: Record<string, string> = {
    belum_diteruskan: 'Belum diteruskan',
    sudah_diteruskan: 'Sudah diteruskan',
    sedang_diproses: 'Sedang diproses',
    selesai: 'Selesai',
};

const administrativeBadge: Record<string, string> = {
    baru_diterima: 'badge-amber',
    menunggu_verifikasi: 'badge-amber',
    terverifikasi: 'badge-green',
    perlu_perbaikan: 'badge-red',
};

const followUpBadge: Record<string, string> = {
    belum_diteruskan: 'badge-neutral',
    sudah_diteruskan: 'badge-navy',
    sedang_diproses: 'badge-amber',
    selesai: 'badge-green',
};

const chartColors = [
    '#0f3d2e',
    '#b8860b',
    '#1f2a44',
    '#598c78',
    '#a5aeb7',
    '#c17b48',
];

function formatNumber(value: number) {
    return new Intl.NumberFormat('id-ID').format(value);
}

function formatDate(date: string) {
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Makassar',
    }).format(new Date(date));
}

function formatMonth(month: string) {
    return new Intl.DateTimeFormat('id-ID', {
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Makassar',
    }).format(new Date(`${month}-01T00:00:00`));
}

function formatPaginationLabel(label: string) {
    const normalized = label.replace(/<[^>]*>/g, '').trim();

    if (
        normalized === 'pagination.previous' ||
        normalized === '&laquo; Previous'
    ) {
        return '‹';
    }

    if (normalized === 'pagination.next' || normalized === 'Next &raquo;') {
        return '›';
    }

    return normalized;
}

function buildQueryString(filters: Filters) {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
        if (value) {
            params.set(key, value);
        }
    });

    return params.toString();
}

function DonutPanel({ title, data }: { title: string; data: DonutItem[] }) {
    const total = data.reduce((sum, item) => sum + item.total, 0);

    return (
        <div className="panel donut-panel">
            <div className="panel-heading">
                <div>
                    <h2>{title}</h2>
                    <p>Distribusi berdasarkan data surat masuk.</p>
                </div>
            </div>

            {data.length > 0 ? (
                <div className="donut-content flex-wrap">
                    <div className="relative h-[170px] w-[170px] shrink-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={data}
                                    dataKey="total"
                                    nameKey="name"
                                    innerRadius={48}
                                    outerRadius={72}
                                    paddingAngle={2}
                                    stroke="none"
                                >
                                    {data.map((item, index) => (
                                        <Cell
                                            key={`${item.name}-${index}`}
                                            fill={item.color}
                                        />
                                    ))}
                                </Pie>
                                <Tooltip
                                    formatter={(value) => [
                                        formatNumber(Number(value)),
                                        'Jumlah surat',
                                    ]}
                                />
                            </PieChart>
                        </ResponsiveContainer>

                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                            <strong className="text-2xl font-bold text-[#25313d]">
                                {formatNumber(total)}
                            </strong>
                            <span className="text-[10px] text-[#8a939c]">
                                Total surat
                            </span>
                        </div>
                    </div>

                    <div className="legend-list">
                        {data.map((item) => (
                            <div className="legend-row" key={item.name}>
                                <i style={{ background: item.color }} />
                                <span>{item.name}</span>
                                <strong>{formatNumber(item.total)}</strong>
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="empty-state">
                    <p>Belum ada data untuk ditampilkan.</p>
                </div>
            )}
        </div>
    );
}

export default function ReportIndex() {
    const page = usePage<PageProps>();
    const { auth } = page.props;

    const {
        stats,
        monthlyStats,
        categoryStats,
        sourceStats,
        letters,
        categories,
        filters,
    } = usePage<PageProps>().props;

    const canExport =
        auth.user.role === 'admin' || auth.user.role === 'sekretariat';

    const [search, setSearch] = useState(filters.search ?? '');
    const [category, setCategory] = useState(filters.category ?? '');
    const [administrativeStatus, setAdministrativeStatus] = useState(
        filters.administrative_status ?? '',
    );
    const [followUpStatus, setFollowUpStatus] = useState(
        filters.follow_up_status ?? '',
    );
    const [source, setSource] = useState(filters.source ?? '');
    const [receivedFrom, setReceivedFrom] = useState(
        filters.received_from ?? '',
    );
    const [receivedTo, setReceivedTo] = useState(filters.received_to ?? '');

    const activeFilters: Filters = {
        search,
        category,
        administrative_status: administrativeStatus,
        follow_up_status: followUpStatus,
        source,
        received_from: receivedFrom,
        received_to: receivedTo,
    };

    const categoryChartData: DonutItem[] = categoryStats.map((item, index) => ({
        name: item.category,
        total: Number(item.total),
        color: chartColors[index % chartColors.length],
    }));

    const sourceChartData: DonutItem[] = sourceStats.map((item) => ({
        name:
            item.source === 'portal'
                ? 'Portal'
                : item.source === 'manual'
                  ? 'Manual'
                  : item.source,
        total: Number(item.total),
        color: item.source === 'portal' ? '#b8860b' : '#0f3d2e',
    }));

    function handleFilter(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        router.get('/laporan', activeFilters, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }

    const exportUrl = `/laporan/export?${buildQueryString(activeFilters)}`;

    return (
        <>
            <Head title="Laporan Surat Masuk" />

            <div className="page-heading">
                <div>
                    <h1>Laporan Surat Masuk</h1>
                    <p>
                        Pantau statistik dan perkembangan pengelolaan surat
                        masuk Balai Bahasa Sulawesi Tenggara.
                    </p>
                </div>

                {canExport && (
                    <a href={exportUrl} className="btn btn-outline">
                        <FileSpreadsheet size={15} />
                        Ekspor Excel
                    </a>
                )}
            </div>

            {/* Statistik */}
            <div
                className="stat-row"
                style={{
                    gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                }}
            >
                <div className="panel stat-card">
                    <div className="stat-top">
                        <span>Total Surat</span>
                        <FileText size={19} />
                    </div>
                    <div className="stat-value">
                        {formatNumber(stats.total)}
                    </div>
                    <div className="stat-sub">Seluruh surat sesuai filter</div>
                </div>

                <div className="panel stat-card">
                    <div className="stat-top">
                        <span>Menunggu Verifikasi</span>
                        <Clock3 size={19} />
                    </div>
                    <div className="stat-value">
                        {formatNumber(stats.pending_review)}
                    </div>
                    <div className="stat-sub">Belum selesai diverifikasi</div>
                </div>

                <div className="panel stat-card">
                    <div className="stat-top">
                        <span>Sudah Diteruskan</span>
                        <Send size={19} />
                    </div>
                    <div className="stat-value">
                        {formatNumber(stats.forwarded)}
                    </div>
                    <div className="stat-sub">Surat yang telah diteruskan</div>
                </div>

                <div className="panel stat-card">
                    <div className="stat-top">
                        <span>Sedang Diproses</span>
                        <Activity size={19} />
                    </div>
                    <div className="stat-value">
                        {formatNumber(stats.in_progress)}
                    </div>
                    <div className="stat-sub">Dalam proses tindak lanjut</div>
                </div>

                <div className="panel stat-card">
                    <div className="stat-top">
                        <span>Selesai</span>
                        <CheckCircle2 size={19} />
                    </div>
                    <div className="stat-value">
                        {formatNumber(stats.completed)}
                    </div>
                    <div className="stat-sub">Tindak lanjut telah selesai</div>
                </div>
            </div>

            {/* Grafik bulanan */}
            <div className="panel bar-panel mb-[14px]">
                <div className="panel-heading">
                    <div>
                        <h2>Tren Surat Masuk</h2>
                        <p>Jumlah surat yang diterima berdasarkan bulan.</p>
                    </div>
                </div>

                {monthlyStats.length > 0 ? (
                    <div className="h-[280px] w-full px-3 pt-5 pb-3">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={monthlyStats}
                                margin={{
                                    top: 10,
                                    right: 15,
                                    left: 0,
                                    bottom: 5,
                                }}
                            >
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="#e8ecef"
                                />
                                <XAxis
                                    dataKey="month"
                                    tickFormatter={formatMonth}
                                    tick={{
                                        fontSize: 10,
                                        fill: '#89929c',
                                    }}
                                    axisLine={{ stroke: '#cfd5db' }}
                                    tickLine={false}
                                    minTickGap={15}
                                />
                                <YAxis
                                    allowDecimals={false}
                                    tick={{
                                        fontSize: 10,
                                        fill: '#89929c',
                                    }}
                                    axisLine={false}
                                    tickLine={false}
                                    width={35}
                                />
                                <Tooltip
                                    labelFormatter={(label) =>
                                        formatMonth(
                                            typeof label === 'string'
                                                ? label
                                                : '',
                                        )
                                    }
                                    formatter={(value) => [
                                        formatNumber(Number(value)),
                                        'Jumlah surat',
                                    ]}
                                    contentStyle={{
                                        borderRadius: 4,
                                        border: '1px solid #e1e5e9',
                                        fontSize: 11,
                                    }}
                                />
                                <Bar
                                    dataKey="total"
                                    name="Jumlah surat"
                                    fill="#0f3d2e"
                                    radius={[3, 3, 0, 0]}
                                    maxBarSize={38}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                ) : (
                    <div className="empty-state">
                        <p>Belum ada data surat masuk.</p>
                    </div>
                )}
            </div>

            {/* Distribusi kategori dan sumber */}
            <div
                className="chart-row"
                style={{
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                }}
            >
                <DonutPanel title="Kategori Surat" data={categoryChartData} />

                <DonutPanel title="Sumber Surat" data={sourceChartData} />
            </div>

            {/* Filter laporan */}
            <div className="panel mb-5">
                <div className="panel-heading">
                    <div>
                        <h2>Filter Laporan</h2>
                        <p>
                            Saring statistik dan daftar surat berdasarkan
                            kriteria tertentu.
                        </p>
                    </div>
                </div>

                <form onSubmit={handleFilter}>
                    <div className="filter-strip flex-wrap">
                        <div className="search-box">
                            <Search size={14} className="shrink-0" />
                            <input
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Cari nomor, pengirim, atau perihal..."
                            />
                        </div>

                        <select
                            value={category}
                            onChange={(event) =>
                                setCategory(event.target.value)
                            }
                            className="select-compact"
                        >
                            <option value="">Semua kategori</option>
                            {categories.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.name}
                                </option>
                            ))}
                        </select>

                        <select
                            value={administrativeStatus}
                            onChange={(event) =>
                                setAdministrativeStatus(event.target.value)
                            }
                            className="select-compact"
                        >
                            <option value="">Semua status administrasi</option>
                            {Object.entries(administrativeLabels).map(
                                ([value, label]) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ),
                            )}
                        </select>

                        <select
                            value={followUpStatus}
                            onChange={(event) =>
                                setFollowUpStatus(event.target.value)
                            }
                            className="select-compact"
                        >
                            <option value="">Semua tindak lanjut</option>
                            {Object.entries(followUpLabels).map(
                                ([value, label]) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ),
                            )}
                        </select>

                        <select
                            value={source}
                            onChange={(event) => setSource(event.target.value)}
                            className="select-compact"
                        >
                            <option value="">Semua sumber surat</option>
                            <option value="portal">Portal</option>
                            <option value="manual">Manual</option>
                        </select>

                        <div className="flex items-center gap-2">
                            <label className="muted text-xs">Dari</label>
                            <input
                                type="date"
                                value={receivedFrom}
                                max={receivedTo || undefined}
                                onChange={(event) =>
                                    setReceivedFrom(event.target.value)
                                }
                                className="select-compact"
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <label className="muted text-xs">Sampai</label>
                            <input
                                type="date"
                                value={receivedTo}
                                min={receivedFrom || undefined}
                                onChange={(event) =>
                                    setReceivedTo(event.target.value)
                                }
                                className="select-compact"
                            />
                        </div>

                        <div className="flex gap-2">
                            <button type="submit" className="btn btn-primary">
                                Terapkan
                            </button>

                            <Link href="/laporan" className="btn btn-outline">
                                Reset
                            </Link>
                        </div>
                    </div>
                </form>
            </div>

            {/* Tabel surat */}
            <div className="panel">
                <div className="panel-heading">
                    <div>
                        <h2>Daftar Surat Masuk</h2>
                        <p>
                            Menampilkan {letters.data.length} dari{' '}
                            {formatNumber(letters.total)} surat.
                        </p>
                    </div>
                </div>

                <div className="table-scroll">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th className="col-no">No.</th>
                                <th>Nomor Registrasi</th>
                                <th>Tanggal Diterima</th>
                                <th>Pengirim</th>
                                <th>Perihal</th>
                                <th>Status Administrasi</th>
                                <th>Tindak Lanjut</th>
                                <th className="col-action">Aksi</th>
                            </tr>
                        </thead>

                        <tbody>
                            {letters.data.length > 0 ? (
                                letters.data.map((letter, index) => (
                                    <tr key={letter.id}>
                                        <td className="col-no muted">
                                            {(letters.current_page - 1) * 10 +
                                                index +
                                                1}
                                        </td>

                                        <td>
                                            <span className="font-semibold">
                                                {letter.registration_number}
                                            </span>
                                        </td>

                                        <td className="muted">
                                            {formatDate(letter.received_at)}
                                        </td>

                                        <td>
                                            <div className="name-cell">
                                                {letter.sender_name}
                                            </div>
                                            <div className="muted text-xs">
                                                {letter.sender_agency ||
                                                    'Perorangan'}
                                            </div>
                                        </td>

                                        <td>
                                            <div
                                                className="font-medium"
                                                style={{
                                                    maxWidth: '260px',
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis',
                                                }}
                                            >
                                                {letter.subject}
                                            </div>
                                            <div className="muted text-xs">
                                                {letter.category_name ||
                                                    'Tidak berkategori'}
                                            </div>
                                        </td>

                                        <td>
                                            <span
                                                className={`badge ${
                                                    administrativeBadge[
                                                        letter
                                                            .administrative_status
                                                    ] ?? 'badge-neutral'
                                                }`}
                                            >
                                                {administrativeLabels[
                                                    letter.administrative_status
                                                ] ??
                                                    letter.administrative_status}
                                            </span>
                                        </td>

                                        <td>
                                            <span
                                                className={`badge ${
                                                    followUpBadge[
                                                        letter.follow_up_status
                                                    ] ?? 'badge-neutral'
                                                }`}
                                            >
                                                {followUpLabels[
                                                    letter.follow_up_status
                                                ] ?? letter.follow_up_status}
                                            </span>
                                        </td>

                                        <td className="col-action">
                                            <Link
                                                href={`/surat-masuk/${letter.id}?return_to=${encodeURIComponent(page.url)}`}
                                                className="btn btn-outline btn-sm"
                                            >
                                                <Eye size={13} />
                                                Detail
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={8}>
                                        <div className="empty-state">
                                            <p>
                                                Belum ada surat masuk yang
                                                sesuai dengan filter.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="table-footer">
                    <span>
                        Halaman {letters.current_page} dari {letters.last_page}{' '}
                        · Total {formatNumber(letters.total)} surat
                    </span>

                    <div className="pagination">
                        {letters.links.map((link, index) =>
                            link.url ? (
                                <Link
                                    key={index}
                                    href={link.url}
                                    preserveScroll
                                    className={
                                        link.active
                                            ? 'page-button page-current'
                                            : 'page-button'
                                    }
                                >
                                    {formatPaginationLabel(link.label)}
                                </Link>
                            ) : (
                                <span key={index} className="page-button">
                                    {formatPaginationLabel(link.label)}
                                </span>
                            ),
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

ReportIndex.layout = {
    breadcrumbs: [
        {
            title: 'Laporan',
            href: '/laporan',
        },
    ],
};
