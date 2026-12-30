import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { ArrowLeft, Eye, Search } from 'lucide-react';
import type { Auth } from '@/types';

type Letter = {
    id: number;
    registration_number: string;
    letter_number: string | null;
    received_at: string;
    sender_name: string;
    sender_agency: string | null;
    subject: string;
    administrative_status: string;
    follow_up_status: string;
    source: string;
    category_name: string | null;
};

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type Category = {
    id: number;
    name: string;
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
    filters: {
        search: string;
        category: string;
        administrative_status: string;
        received_from: string;
        received_to: string;
    };
};

const administrativeLabels: Record<string, string> = {
    baru_diterima: 'Baru diterima',
    menunggu_verifikasi: 'Menunggu verifikasi',
    terverifikasi: 'Terverifikasi',
    perlu_perbaikan: 'Perlu perbaikan',
};

const administrativeBadge: Record<string, string> = {
    baru_diterima: 'badge-amber',
    menunggu_verifikasi: 'badge-amber',
    terverifikasi: 'badge-green',
    perlu_perbaikan: 'badge-red',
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

export default function IncomingLettersArchive() {
    const { letters, categories, filters } = usePage<PageProps>().props;

    const [search, setSearch] = useState(filters.search ?? '');
    const [category, setCategory] = useState(filters.category ?? '');
    const [administrativeStatus, setAdministrativeStatus] = useState(
        filters.administrative_status ?? '',
    );
    const [receivedFrom, setReceivedFrom] = useState(
        filters.received_from ?? '',
    );
    const [receivedTo, setReceivedTo] = useState(filters.received_to ?? '');

    function handleFilter(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        router.get(
            '/surat-masuk/arsip',
            {
                search,
                category,
                administrative_status: administrativeStatus,
                received_from: receivedFrom,
                received_to: receivedTo,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    }

    return (
        <>
            <Head title="Arsip Surat Masuk" />

            <div className="page-heading">
                <div>
                    <h1>Arsip Surat Masuk</h1>
                    <p>
                        Daftar surat masuk yang telah menyelesaikan seluruh
                        proses tindak lanjut.
                    </p>
                </div>

                <Link href="/surat-masuk" className="btn btn-outline">
                    <ArrowLeft size={15} />
                    Kembali
                </Link>
            </div>

            <div className="panel">
                <div className="panel-heading">
                    <div>
                        <h2>Daftar Arsip</h2>
                        <p>
                            Menampilkan {letters.data.length} dari{' '}
                            {letters.total} surat yang telah selesai.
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
                                href="/surat-masuk/arsip"
                                className="btn btn-outline"
                            >
                                Reset
                            </Link>
                        </div>
                    </div>
                </form>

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
                                                    'Tanpa kategori'}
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
                                            <span className="badge badge-green">
                                                Selesai
                                            </span>
                                        </td>

                                        <td className="col-action">
                                            <Link
                                                href={`/surat-masuk/${letter.id}?return_to=${encodeURIComponent(
                                                    window.location.pathname +
                                                        window.location.search,
                                                )}`}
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
                                                Belum ada surat yang masuk ke
                                                dalam arsip.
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

IncomingLettersArchive.layout = {
    breadcrumbs: [
        {
            title: 'Surat Masuk',
            href: '/surat-masuk',
        },
        {
            title: 'Arsip Surat',
            href: '/surat-masuk/arsip',
        },
    ],
};
