import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Plus, Search, FileSpreadsheet, Eye } from 'lucide-react';
import type { Auth } from '@/types';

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
    category_name: string;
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
    search: string;
    category: string;
    administrative_status: string;
    follow_up_status: string;
    source: string;
    received_from: string;
    received_to: string;
};

type PageProps = {
    auth: Auth;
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

function formatDate(date: string) {
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Makassar',
    }).format(new Date(date));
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

export default function IncomingLettersIndex() {
    const { auth, letters, categories, filters } = usePage<PageProps>().props;

    const canManageLetters =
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

    function handleFilter(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        router.get('/surat-masuk', activeFilters, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }

    const exportUrl = `/surat-masuk/export?${buildQueryString(activeFilters)}`;

    return (
        <>
            <Head title="Surat Masuk" />

            <div className="page-heading">
                <div>
                    <h1>Surat Masuk</h1>
                    <p>
                        Kelola dan pantau seluruh surat masuk Balai Bahasa
                        Sulawesi Tenggara.
                    </p>
                </div>

                {canManageLetters && (
                    <div className="flex flex-wrap gap-2">
                        <a href={exportUrl} className="btn btn-outline">
                            <FileSpreadsheet size={15} />
                            Ekspor Excel
                        </a>

                        <Link
                            href="/surat-masuk/tambah"
                            className="btn btn-primary"
                        >
                            <Plus size={16} />
                            Tambah Surat
                        </Link>
                    </div>
                )}
            </div>

            <div className="panel mb-5">
                <div className="panel-heading">
                    <div>
                        <h2>Filter Surat</h2>
                        <p>
                            Cari dan saring surat berdasarkan informasi yang
                            tersedia.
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

                            <Link
                                href="/surat-masuk"
                                className="btn btn-outline"
                            >
                                Reset
                            </Link>
                        </div>
                    </div>
                </form>
            </div>

            <div className="panel">
                <div className="panel-heading">
                    <div>
                        <h2>Daftar Surat Masuk</h2>
                        <p>
                            Menampilkan {letters.data.length} dari{' '}
                            {letters.total} surat.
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
                                                {letter.category_name}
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
                                                href={`/surat-masuk/${letter.id}`}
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
                        · Total {letters.total} surat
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

IncomingLettersIndex.layout = {
    breadcrumbs: [
        {
            title: 'Surat Masuk',
            href: '/surat-masuk',
        },
    ],
};
