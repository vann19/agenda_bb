import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import {
    Check,
    ChevronLeft,
    ChevronRight,
    Edit3,
    Eye,
    Filter,
    List,
    MapPin,
    Plus,
    Search,
    Send,
    Trash2,
    Users,
    X,
} from 'lucide-react';

type Category = 'kunjungan' | 'permintaan_layanan' | 'koordinasi';
type Status = 'terkirim' | 'gagal' | 'menunggu';
type Activity = {
    id: number;
    category: Category;
    category_label: string;
    name: string;
    place: string;
    date: string;
    employees: number;
    status: Status;
    notes?: string;
    recipients?: Recipient[];
};
type Recipient = {
    id: number;
    employee_id: number;
    name: string;
    phone: string;
    status: Status;
};
type Employee = {
    id: number;
    name: string;
    job: string;
    phone: string;
    active: boolean;
};
type Page<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
    links: { label: string; url: string | null; active: boolean }[];
};
type Props = {
    dashboard?: {
        period: string;
        summary: { total: number; categories: Record<string, number> };
        weekly: Record<string, Record<string, number>>;
        letters: {
            summary: {
                total: number;
                pending_verification: number;
                in_progress: number;
                completed: number;
            };
            weekly: Record<string, Record<string, number>>;
        };
        activities: Page<Activity>;
        latest_letters: {
            id: number;
            registration_number: string;
            sender_name: string;
            subject: string;
            received_at: string | null;
            administrative_status: string;
            follow_up_status: string;
        }[];
    };
    activityPage?: { activities: Page<Activity> };
    formPage?: { employees: Employee[] };
    detailPage?: Activity;
    resultPage?: Activity;
    editPage?: { activity: Activity; employees: Employee[] };
    employeePage?: { employees: Page<Employee> };
    logPage?: {
        logs: Page<{
            id: number;
            activity: string;
            employee: string;
            phone: string;
            status: Status;
            sent_at: string | null;
        }>;
    };
    flash?: { success?: string; error?: string };
    errors: Record<string, string>;
};
const labels: Record<Category, string> = {
    kunjungan: 'Kunjungan',
    permintaan_layanan: 'Permintaan Layanan',
    koordinasi: 'Koordinasi',
};
const colors: Record<Category, string> = {
    kunjungan: '#0F3D2E',
    permintaan_layanan: '#B8860B',
    koordinasi: '#1F2A44',
};
const cx = (...v: Array<string | false | undefined>) =>
    v.filter(Boolean).join(' ');
function Badge({
    children,
    tone = 'neutral',
}: {
    children: React.ReactNode;
    tone?: string;
}) {
    return <span className={`badge badge-${tone}`}>{children}</span>;
}
function Button({
    children,
    variant = 'primary',
    onClick,
    type = 'button',
    disabled = false,
}: {
    children: React.ReactNode;
    variant?: string;
    onClick?: () => void;
    type?: 'button' | 'submit';
    disabled?: boolean;
}) {
    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled}
            className={`btn btn-${variant}`}
        >
            {children}
        </button>
    );
}
function Panel({
    children,
    className = '',
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return <section className={`panel ${className}`}>{children}</section>;
}
function Title({
    title,
    note,
    action,
}: {
    title: string;
    note?: string;
    action?: React.ReactNode;
}) {
    return (
        <div className="panel-heading">
            <div>
                <h2>{title}</h2>
                {note && <p>{note}</p>}
            </div>
            {action}
        </div>
    );
}
function Status({ status }: { status: Status }) {
    return (
        <Badge
            tone={
                status === 'terkirim'
                    ? 'green'
                    : status === 'gagal'
                      ? 'red'
                      : 'amber'
            }
        >
            <i className="status-dot" />
            {status === 'terkirim'
                ? 'Terkirim'
                : status === 'gagal'
                  ? 'Gagal'
                  : 'Menunggu'}
        </Badge>
    );
}
function Pager({
    page,
    go,
}: {
    page: Page<unknown>;
    go: (url: string) => void;
}) {
    const links = page.links;
    return (
        <div className="pagination">
            {links.map((l, i) => {
                const isPrev = i === 0,
                    isNext = i === links.length - 1;
                return (
                    <button
                        key={i}
                        disabled={!l.url}
                        aria-label={
                            isPrev
                                ? 'Halaman sebelumnya'
                                : isNext
                                  ? 'Halaman berikutnya'
                                  : `Halaman ${l.label}`
                        }
                        title={
                            isPrev
                                ? 'Sebelumnya'
                                : isNext
                                  ? 'Berikutnya'
                                  : undefined
                        }
                        className={cx(
                            'page-button',
                            l.active && 'page-current',
                        )}
                        onClick={() => l.url && go(l.url)}
                    >
                        {isPrev ? (
                            <ChevronLeft size={15} />
                        ) : isNext ? (
                            <ChevronRight size={15} />
                        ) : (
                            <span
                                dangerouslySetInnerHTML={{ __html: l.label }}
                            />
                        )}
                    </button>
                );
            })}
        </div>
    );
}
function ActivityTable({
    items,
    onView,
    onDelete,
    onSend,
}: {
    items: Activity[];
    onView: (id: number) => void;
    onDelete: (id: number) => void;
    onSend: (id: number) => void;
}) {
    return (
        <div className="table-scroll">
            <table className="data-table">
                <thead>
                    <tr>
                        <th>No</th>
                        <th>Kategori</th>
                        <th>Nama Kegiatan</th>
                        <th>Tempat</th>
                        <th>Tanggal &amp; Jam</th>
                        <th>Pegawai Tujuan</th>
                        <th>Status WA</th>
                        <th>Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    {items.map((a, i) => (
                        <tr key={a.id}>
                            <td>{i + 1}</td>
                            <td>
                                <Badge
                                    tone={
                                        a.category === 'kunjungan'
                                            ? 'green'
                                            : a.category === 'koordinasi'
                                              ? 'navy'
                                              : 'amber'
                                    }
                                >
                                    {a.category_label}
                                </Badge>
                            </td>
                            <td className="name-cell">
                                <button
                                    className="table-link"
                                    onClick={() => onView(a.id)}
                                >
                                    {a.name}
                                </button>
                            </td>
                            <td>{a.place}</td>
                            <td>{a.date}</td>
                            <td>{a.employees} pegawai</td>
                            <td>
                                <Status status={a.status} />
                            </td>
                            <td>
                                <button
                                    className="icon-button"
                                    title="Lihat"
                                    onClick={() => onView(a.id)}
                                >
                                    <Eye size={15} />
                                </button>
                                <button
                                    className="icon-button"
                                    title="Kirim ulang"
                                    onClick={() => onSend(a.id)}
                                >
                                    <Send size={14} />
                                </button>
                                <button
                                    className="icon-button"
                                    title="Hapus"
                                    onClick={() => onDelete(a.id)}
                                >
                                    <Trash2 size={14} />
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {!items.length && (
                <div className="empty-state">Belum ada data kegiatan</div>
            )}
        </div>
    );
}

export default function Welcome() {
    const p = usePage<Props>().props;
    const [q, setQ] = useState('');
    const [cat, setCat] = useState('');
    const [toast, setToast] = useState(
        p.flash?.success || p.flash?.error || '',
    );
    const [personQ, setPersonQ] = useState('');
    const [selected, setSelected] = useState<number[]>(
        p.editPage?.activity.recipients?.map((r) => r.employee_id) || [],
    );
    const form = useForm({
        kategori: 'kunjungan' as Category,
        nama_kegiatan: '',
        tempat: '',
        waktu_kegiatan: '',
        catatan: '',
        employee_ids: [] as number[],
    });
    useEffect(() => {
        if (p.flash?.success || p.flash?.error) {
            setToast(p.flash.success || p.flash.error || '');
            const t = setTimeout(() => setToast(''), 3500);
            return () => clearTimeout(t);
        }
    }, [p.flash]);
    const go = (url: string) =>
        router.get(url, {}, { preserveState: true, preserveScroll: true });
    const [pendingDelete, setPendingDelete] = useState<number | null>(null);
    const del = (id: number) => setPendingDelete(id);
    const confirmDelete = () => {
        if (pendingDelete === null) return;
        router.delete(`/activities/${pendingDelete}`, {
            preserveScroll: true,
            onFinish: () => setPendingDelete(null),
        });
    };
    const resend = (id: number) =>
        router.post(`/activities/${id}/resend`, {}, { preserveScroll: true });
    const search = (path: string) =>
        go(
            `${path}?${new URLSearchParams({ ...(q ? { q } : {}), ...(cat ? { kategori: cat } : {}) }).toString()}`,
        );
    const screen = p.dashboard
        ? 'Dashboard'
        : p.formPage
          ? 'Input Kegiatan'
          : p.detailPage
            ? 'Detail Kegiatan'
            : p.resultPage
              ? 'Hasil Pengiriman'
              : p.employeePage
                ? 'Data Pegawai'
                : p.logPage
                  ? 'Riwayat Pesan WhatsApp'
                  : p.activityPage
                    ? 'Daftar Kegiatan'
                    : 'Input Kegiatan';
    const people = p.formPage?.employees || p.editPage?.employees || [];
    const edit = p.editPage?.activity;
    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((d) => ({ ...d, employee_ids: selected }));
        if (edit) {
            form.put(`/activities/${edit.id}`);
        } else {
            form.post('/activities');
        }
    };
    return (
        <>
            <Head title={`${screen} | Agenda Kantor`} />

            {p.dashboard && (
                <Dashboard
                    data={p.dashboard}
                    q={q}
                    cat={cat}
                    setQ={setQ}
                    setCat={setCat}
                    go={go}
                    search={search}
                    del={del}
                    resend={resend}
                />
            )}

            {(p.formPage || p.editPage) && (
                <FormView
                    p={p}
                    form={form}
                    people={people}
                    selected={selected}
                    setSelected={setSelected}
                    personQ={personQ}
                    setPersonQ={setPersonQ}
                    submit={submit}
                />
            )}

            {p.activityPage && (
                <ListView
                    data={p.activityPage.activities}
                    q={q}
                    setQ={setQ}
                    search={() => search('/activities')}
                    go={go}
                    del={del}
                    resend={resend}
                />
            )}

            {p.employeePage && (
                <EmployeeView
                    data={p.employeePage.employees}
                    q={q}
                    setQ={setQ}
                    go={go}
                />
            )}

            {p.logPage && (
                <LogView data={p.logPage.logs} q={q} setQ={setQ} go={go} />
            )}

            {p.detailPage && (
                <DetailView
                    data={p.detailPage}
                    del={del}
                    resend={resend}
                    go={go}
                />
            )}

            {p.resultPage && <ResultView data={p.resultPage} go={go} />}

            {toast && (
                <div className="toast">
                    <Check size={16} />
                    {toast}
                    <button onClick={() => setToast('')}>
                        <X size={14} />
                    </button>
                </div>
            )}

            {pendingDelete !== null && (
                <div className="modal-backdrop">
                    <div
                        className="employee-modal"
                        role="dialog"
                        aria-modal="true"
                    >
                        <div className="modal-heading">
                            <div>
                                <h2>Hapus Kegiatan</h2>
                                <p>
                                    Kegiatan akan dihapus dari daftar. Tindakan
                                    ini tidak dapat dibatalkan dari halaman ini.
                                </p>
                            </div>
                        </div>

                        <div className="modal-actions">
                            <Button
                                variant="outline"
                                onClick={() => setPendingDelete(null)}
                            >
                                Batal
                            </Button>

                            <Button variant="danger" onClick={confirmDelete}>
                                <Trash2 size={15} /> Hapus
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

function Dashboard({
    data,
    q,
    cat,
    setQ,
    setCat,
    go,
    search,
    del,
    resend,
}: {
    data: NonNullable<Props['dashboard']>;
    q: string;
    cat: string;
    setQ: (v: string) => void;
    setCat: (v: string) => void;
    go: (u: string) => void;
    search: (p: string) => void;
    del: (id: number) => void;
    resend: (id: number) => void;
}) {
    const total = data.summary.total;
    const letterStats = data.letters.summary;
    const cs = ['kunjungan', 'permintaan_layanan', 'koordinasi'] as Category[];
    const letterStatuses = [
        {
            key: 'belum_diteruskan',
            label: 'Belum Diteruskan',
            color: '#9ca3af',
        },
        {
            key: 'sudah_diteruskan',
            label: 'Sudah Diteruskan',
            color: '#1f2a44',
        },
        {
            key: 'sedang_diproses',
            label: 'Sedang Diproses',
            color: '#b8860b',
        },
        {
            key: 'selesai',
            label: 'Selesai',
            color: '#0f3d2e',
        },
    ] as const;
    return (
        <>
            <div className="page-heading">
                <div>
                    <h1>Dashboard</h1>
                    <p>Ringkasan statistik kegiatan dan surat masuk.</p>
                </div>
            </div>
            <div className="dashboard-section-heading">
                <Button onClick={() => go('/activities/create')}>
                    <Plus size={16} /> Tambah Kegiatan
                </Button>
            </div>
            <div className="stat-row">
                <Panel className="stat-card">
                    <div className="stat-top">
                        <span>Total Kegiatan Bulan Ini</span>
                        <span>▣</span>
                    </div>
                    <div className="stat-value">{total}</div>
                    <div className="stat-sub">Kegiatan terdata</div>
                </Panel>
                {cs.map((c) => (
                    <Panel className="stat-card" key={c}>
                        <div className="stat-top">
                            <span>{labels[c]}</span>
                            <span>◈</span>
                        </div>
                        <div className="stat-value">
                            {data.summary.categories[c] || 0}
                        </div>
                        <div className="stat-sub">Kegiatan terdata</div>
                    </Panel>
                ))}
            </div>
            <div className="dashboard-section">
                <div className="dashboard-section-heading">
                    <Button
                        variant="outline"
                        onClick={() => go('/surat-masuk')}
                    >
                        <List size={15} /> Lihat Semua Surat
                    </Button>
                </div>

                <div className="stat-row">
                    <Panel className="stat-card">
                        <div className="stat-top">
                            <span>Total Surat Masuk</span>
                            <span>▣</span>
                        </div>
                        <div className="stat-value">{letterStats.total}</div>
                        <div className="stat-sub">Surat terdata</div>
                    </Panel>

                    <Panel className="stat-card">
                        <div className="stat-top">
                            <span>Menunggu Verifikasi</span>
                            <span>◈</span>
                        </div>
                        <div className="stat-value">
                            {letterStats.pending_verification}
                        </div>
                        <div className="stat-sub">Surat perlu diverifikasi</div>
                    </Panel>

                    <Panel className="stat-card">
                        <div className="stat-top">
                            <span>Sedang Diproses</span>
                            <span>◷</span>
                        </div>
                        <div className="stat-value">
                            {letterStats.in_progress}
                        </div>
                        <div className="stat-sub">
                            Surat dalam tindak lanjut
                        </div>
                    </Panel>

                    <Panel className="stat-card">
                        <div className="stat-top">
                            <span>Selesai</span>
                            <span>✓</span>
                        </div>
                        <div className="stat-value">
                            {letterStats.completed}
                        </div>
                        <div className="stat-sub">Surat telah diselesaikan</div>
                    </Panel>
                </div>
            </div>
            <div className="chart-row">
                <Panel className="donut-panel">
                    <Title
                        title="Kegiatan per Kategori"
                        note="Distribusi kegiatan sesuai periode"
                    />
                    <div className="donut-content">
                        <div
                            className="donut-chart"
                            style={{
                                background: `conic-gradient(${colors.kunjungan} 0 ${((data.summary.categories.kunjungan || 0) / Math.max(1, total)) * 100}%,${colors.permintaan_layanan} 0 ${((data.summary.categories.kunjungan + data.summary.categories.permintaan_layanan) / Math.max(1, total)) * 100}%,${colors.koordinasi} 0 100%)`,
                            }}
                        >
                            <div className="donut-hole">
                                <strong>{total}</strong>
                                <span>Kegiatan</span>
                            </div>
                        </div>
                        <div className="legend-list">
                            {cs.map((c) => (
                                <div className="legend-row" key={c}>
                                    <i style={{ background: colors[c] }} />
                                    <span>{labels[c]}</span>
                                    <strong>
                                        {data.summary.categories[c] || 0}
                                    </strong>
                                </div>
                            ))}
                        </div>
                    </div>
                </Panel>
                <Panel className="bar-panel">
                    <Title
                        title="Aktivitas per Minggu"
                        note="Jumlah kegiatan berdasarkan kategori"
                    />
                    <div className="bar-chart">
                        <div className="y-axis">
                            <span>15</span>
                            <span>10</span>
                            <span>5</span>
                            <span>0</span>
                        </div>
                        <div className="plot-area">
                            <div className="grid-line line-15" />
                            <div className="grid-line line-10" />
                            <div className="grid-line line-5" />
                            <div className="bar-groups">
                                {Object.entries(data.weekly).map(([w, row]) => (
                                    <div className="bar-group" key={w}>
                                        <div className="bars">
                                            {cs.map((c) => (
                                                <div
                                                    className="bar"
                                                    key={c}
                                                    style={{
                                                        height: `${Math.max(3, (row[c] || 0) * 6)}px`,
                                                        background: colors[c],
                                                    }}
                                                >
                                                    <span>{row[c] || 0}</span>
                                                </div>
                                            ))}
                                        </div>
                                        <span className="week-label">
                                            Minggu {w}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </Panel>
            </div>
            <Panel className="bar-panel mb-5 pb-10">
                <Title
                    title="Surat Masuk per Minggu"
                    note="Jumlah surat berdasarkan status tindak lanjut"
                />

                <div className="legend-list p-5">
                    {letterStatuses.map((status) => (
                        <div className="legend-row" key={status.key}>
                            <i style={{ background: status.color }} />
                            <span>{status.label}</span>
                        </div>
                    ))}
                </div>

                <div className="bar-chart letter-weekly-chart">
                    <div className="y-axis">
                        <span>15</span>
                        <span>10</span>
                        <span>5</span>
                        <span>0</span>
                    </div>

                    <div className="plot-area">
                        <div className="grid-line line-15" />
                        <div className="grid-line line-10" />
                        <div className="grid-line line-5" />

                        <div className="bar-groups">
                            {Object.entries(data.letters.weekly).map(
                                ([week, row]) => (
                                    <div className="bar-group" key={week}>
                                        <div className="bars">
                                            {letterStatuses.map((status) => {
                                                const value =
                                                    row[status.key] || 0;

                                                return (
                                                    <div
                                                        className="bar"
                                                        key={status.key}
                                                        style={{
                                                            height: `${Math.max(3, value * 6)}px`,
                                                            background:
                                                                status.color,
                                                        }}
                                                    >
                                                        <span>{value}</span>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        <span className="week-label">
                                            Minggu {week}
                                        </span>
                                    </div>
                                ),
                            )}
                        </div>
                    </div>
                </div>
            </Panel>
            <Panel className="activity-panel">
                <Title
                    title="Surat Masuk Terbaru"
                    note="Lima surat yang terakhir diterima"
                    action={
                        <Button
                            variant="outline"
                            onClick={() => go('/surat-masuk')}
                        >
                            <List size={15} /> Lihat Semua
                        </Button>
                    }
                />

                <div className="table-scroll">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>No</th>
                                <th>Nomor Registrasi</th>
                                <th>Pengirim</th>
                                <th>Perihal</th>
                                <th>Diterima</th>
                                <th>Status Administrasi</th>
                                <th>Tindak Lanjut</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>

                        <tbody>
                            {data.latest_letters.map((letter, index) => (
                                <tr key={letter.id}>
                                    <td>{index + 1}</td>

                                    <td className="name-cell">
                                        <button
                                            className="table-link"
                                            onClick={() =>
                                                go(
                                                    `/surat-masuk/${letter.id}?return_to=/dashboard`,
                                                )
                                            }
                                        >
                                            {letter.registration_number}
                                        </button>
                                    </td>

                                    <td>{letter.sender_name}</td>

                                    <td>{letter.subject}</td>

                                    <td>{letter.received_at || '-'}</td>

                                    <td>
                                        <Badge
                                            tone={
                                                letter.administrative_status ===
                                                'terverifikasi'
                                                    ? 'green'
                                                    : letter.administrative_status ===
                                                        'perlu_perbaikan'
                                                      ? 'amber'
                                                      : 'navy'
                                            }
                                        >
                                            {{
                                                baru_diterima: 'Baru Diterima',
                                                menunggu_verifikasi:
                                                    'Menunggu Verifikasi',
                                                terverifikasi: 'Terverifikasi',
                                                perlu_perbaikan:
                                                    'Perlu Perbaikan',
                                            }[letter.administrative_status] ??
                                                letter.administrative_status}
                                        </Badge>
                                    </td>

                                    <td>
                                        <Badge
                                            tone={
                                                letter.follow_up_status ===
                                                'selesai'
                                                    ? 'green'
                                                    : letter.follow_up_status ===
                                                        'sedang_diproses'
                                                      ? 'navy'
                                                      : 'amber'
                                            }
                                        >
                                            {{
                                                belum_diteruskan:
                                                    'Belum Diteruskan',
                                                sudah_diteruskan:
                                                    'Sudah Diteruskan',
                                                sedang_diproses:
                                                    'Sedang Diproses',
                                                selesai: 'Selesai',
                                            }[letter.follow_up_status] ??
                                                letter.follow_up_status}
                                        </Badge>
                                    </td>

                                    <td>
                                        <button
                                            className="icon-button"
                                            title="Lihat detail surat"
                                            onClick={() =>
                                                go(
                                                    `/surat-masuk/${letter.id}?return_to=/dashboard`,
                                                )
                                            }
                                        >
                                            <Eye size={15} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {!data.latest_letters.length && (
                        <div className="empty-state">Belum ada surat masuk</div>
                    )}
                </div>
            </Panel>
            <Panel className="activity-panel">
                <Title
                    title="Rincian Kegiatan"
                    note="Daftar kegiatan yang tercatat"
                    action={
                        <Button
                            variant="outline"
                            onClick={() => go('/activities')}
                        >
                            <List size={15} /> Lihat Semua
                        </Button>
                    }
                />
                <div className="table-controls">
                    <div className="tabs">
                        {[['', 'Semua'], ...cs.map((c) => [c, labels[c]])].map(
                            ([v, l]) => (
                                <button
                                    key={v}
                                    className={cat === v ? 'tab-active' : ''}
                                    onClick={() => {
                                        setCat(v);
                                        go(
                                            `/dashboard?${v ? `kategori=${v}` : ''}`,
                                        );
                                    }}
                                >
                                    {l}
                                </button>
                            ),
                        )}
                    </div>
                    <div className="control-right">
                        <label className="search-box">
                            <Search size={15} />
                            <input
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                onKeyDown={(e) =>
                                    e.key === 'Enter' && search('/dashboard')
                                }
                                placeholder="Cari kegiatan..."
                            />
                        </label>
                        <button
                            className="btn btn-outline btn-sm"
                            onClick={() => search('/dashboard')}
                        >
                            <Filter size={14} /> Cari
                        </button>
                    </div>
                </div>
                <ActivityTable
                    items={data.activities.data}
                    onView={(id) => go(`/activities/${id}`)}
                    onDelete={del}
                    onSend={resend}
                />
                <div className="table-footer">
                    <span>
                        Menampilkan {data.activities.from || 0}–
                        {data.activities.to || 0} dari {data.activities.total}
                    </span>
                    <Pager page={data.activities} go={go} />
                </div>
            </Panel>
        </>
    );
}
function ListView({
    data,
    q,
    setQ,
    search,
    go,
    del,
    resend,
}: {
    data: Page<Activity>;
    q: string;
    setQ: (v: string) => void;
    search: () => void;
    go: (u: string) => void;
    del: (id: number) => void;
    resend: (id: number) => void;
}) {
    return (
        <>
            <div className="page-heading">
                <div>
                    <h1>Daftar Kegiatan</h1>
                    <p>Seluruh kegiatan yang telah dicatat.</p>
                </div>
                <Button onClick={() => go('/activities/create')}>
                    <Plus size={16} /> Tambah Kegiatan
                </Button>
            </div>
            <Panel className="full-table-panel">
                <div className="full-table-controls">
                    <span className="table-result">
                        {data.total} kegiatan terdaftar
                    </span>
                    <div className="control-right">
                        <label className="search-box">
                            <Search size={15} />
                            <input
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && search()}
                                placeholder="Cari kegiatan..."
                            />
                        </label>
                        <Button variant="outline" onClick={search}>
                            <Filter size={14} /> Cari
                        </Button>
                    </div>
                </div>
                <ActivityTable
                    items={data.data}
                    onView={(id) => go(`/activities/${id}`)}
                    onDelete={del}
                    onSend={resend}
                />
                <div className="table-footer">
                    <span>{data.total} kegiatan</span>
                    <Pager page={data} go={go} />
                </div>
            </Panel>
        </>
    );
}
function FormView({
    p,
    form,
    people,
    selected,
    setSelected,
    personQ,
    setPersonQ,
    submit,
}: {
    p: Props;
    form: ReturnType<
        typeof useForm<{
            kategori: Category;
            nama_kegiatan: string;
            tempat: string;
            waktu_kegiatan: string;
            catatan: string;
            employee_ids: number[];
        }>
    >;
    people: Employee[];
    selected: number[];
    setSelected: (v: number[]) => void;
    personQ: string;
    setPersonQ: (v: string) => void;
    submit: (e: React.FormEvent) => void;
}) {
    const filtered = people.filter((x) =>
        `${x.name} ${x.job}`.toLowerCase().includes(personQ.toLowerCase()),
    );
    return (
        <>
            <div className="page-heading">
                <div>
                    <h1>{p.editPage ? 'Edit Kegiatan' : 'Tambah Kegiatan'}</h1>
                    <p>
                        Lengkapi informasi kegiatan dan tentukan pegawai
                        penerima.
                    </p>
                </div>
                <Button
                    variant="outline"
                    onClick={() => router.get('/dashboard')}
                >
                    <ChevronLeft size={16} /> Kembali
                </Button>
            </div>
            <form onSubmit={submit}>
                <div className="form-layout">
                    <Panel className="form-panel">
                        <Title
                            title="Informasi Kegiatan"
                            note="Kolom bertanda * wajib diisi"
                        />
                        <div className="form-fields">
                            <div className="field">
                                <label>
                                    Kategori <b>*</b>
                                </label>
                                <select
                                    value={form.data.kategori}
                                    onChange={(e) =>
                                        form.setData(
                                            'kategori',
                                            e.target.value as Category,
                                        )
                                    }
                                >
                                    <option value="kunjungan">Kunjungan</option>
                                    <option value="permintaan_layanan">
                                        Permintaan Layanan
                                    </option>
                                    <option value="koordinasi">
                                        Koordinasi
                                    </option>
                                </select>
                                {form.errors.kategori && (
                                    <small className="field-error">
                                        {form.errors.kategori}
                                    </small>
                                )}
                            </div>
                            <div className="field">
                                <label>
                                    Nama Kegiatan <b>*</b>
                                </label>
                                <input
                                    value={form.data.nama_kegiatan}
                                    onChange={(e) =>
                                        form.setData(
                                            'nama_kegiatan',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Masukkan nama kegiatan"
                                />
                                {form.errors.nama_kegiatan && (
                                    <small className="field-error">
                                        {form.errors.nama_kegiatan}
                                    </small>
                                )}
                            </div>
                            <div className="field">
                                <label>
                                    Tempat Kegiatan <b>*</b>
                                </label>
                                <div className="input-icon">
                                    <MapPin size={16} />
                                    <input
                                        value={form.data.tempat}
                                        onChange={(e) =>
                                            form.setData(
                                                'tempat',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Nama tempat atau alamat"
                                    />
                                </div>
                                {form.errors.tempat && (
                                    <small className="field-error">
                                        {form.errors.tempat}
                                    </small>
                                )}
                            </div>
                            <div className="field">
                                <label>
                                    Tanggal dan Jam Kegiatan <b>*</b>
                                </label>
                                <div className="date-time">
                                    <input
                                        type="datetime-local"
                                        value={form.data.waktu_kegiatan}
                                        onChange={(e) =>
                                            form.setData(
                                                'waktu_kegiatan',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                {form.errors.waktu_kegiatan && (
                                    <small className="field-error">
                                        {form.errors.waktu_kegiatan}
                                    </small>
                                )}
                            </div>
                            <div className="field">
                                <label>Catatan</label>
                                <textarea
                                    value={form.data.catatan}
                                    onChange={(e) =>
                                        form.setData('catatan', e.target.value)
                                    }
                                    placeholder="Tambahkan catatan"
                                    rows={3}
                                />
                            </div>
                        </div>
                        <div className="employee-select">
                            <div className="employee-head">
                                <div>
                                    <h3>
                                        Pegawai Tujuan <b>*</b>
                                    </h3>
                                    <p>
                                        Pilih pegawai penerima pesan WhatsApp.
                                    </p>
                                </div>
                                <span className="selected-count">
                                    {selected.length} dipilih
                                </span>
                            </div>
                            <div className="employee-tools">
                                <label className="search-box">
                                    <Search size={15} />
                                    <input
                                        value={personQ}
                                        onChange={(e) =>
                                            setPersonQ(e.target.value)
                                        }
                                        placeholder="Cari nama atau jabatan..."
                                    />
                                </label>
                                <label className="select-all">
                                    <input
                                        type="checkbox"
                                        checked={
                                            selected.length === people.length &&
                                            people.length > 0
                                        }
                                        onChange={(e) =>
                                            setSelected(
                                                e.target.checked
                                                    ? people.map((x) => x.id)
                                                    : [],
                                            )
                                        }
                                    />{' '}
                                    Pilih Semua
                                </label>
                            </div>
                            <div className="employee-list">
                                {filtered.map((x) => (
                                    <label className="employee-row" key={x.id}>
                                        <input
                                            type="checkbox"
                                            checked={selected.includes(x.id)}
                                            onChange={(e) =>
                                                setSelected(
                                                    e.target.checked
                                                        ? [...selected, x.id]
                                                        : selected.filter(
                                                              (id) =>
                                                                  id !== x.id,
                                                          ),
                                                )
                                            }
                                        />
                                        <span className="employee-name">
                                            {x.name}
                                            <small>{x.job}</small>
                                        </span>
                                        <span className="employee-phone">
                                            {x.phone}
                                        </span>
                                    </label>
                                ))}
                            </div>
                            {form.errors.employee_ids && (
                                <small className="field-error">
                                    {form.errors.employee_ids}
                                </small>
                            )}
                        </div>
                        <div className="form-actions">
                            <Button
                                variant="outline"
                                onClick={() => router.get('/dashboard')}
                            >
                                Batal
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                <Send size={15} />{' '}
                                {form.processing
                                    ? 'Menyimpan…'
                                    : 'Simpan & Kirim ke WhatsApp'}
                            </Button>
                        </div>
                    </Panel>
                    <Panel className="preview-panel">
                        <Title
                            title="Pratinjau Pesan WhatsApp"
                            note="Tampilan pesan yang diterima pegawai"
                        />
                        <div className="preview-meta">
                            <span>
                                <i className="wa-dot" />
                                WhatsApp
                            </span>
                            <span>Pratinjau</span>
                        </div>
                        <div className="message-bubble">
                            <strong>*Agenda Kantor*</strong>
                            <p>
                                <b>Kategori:</b> {labels[form.data.kategori]}
                            </p>
                            <p>
                                <b>Kegiatan:</b>{' '}
                                {form.data.nama_kegiatan ||
                                    'Nama kegiatan akan ditampilkan di sini'}
                            </p>
                            <p>
                                <b>Tempat:</b>{' '}
                                {form.data.tempat || 'Tempat kegiatan'}
                            </p>
                            <p>
                                <b>Waktu:</b>{' '}
                                {form.data.waktu_kegiatan
                                    ? form.data.waktu_kegiatan
                                          .replace('T', ' ')
                                          .replace(':', '.') + ' WITA'
                                    : 'Tanggal dan waktu kegiatan'}
                            </p>
                            <p>
                                <b>Catatan:</b> {form.data.catatan || '—'}
                            </p>
                        </div>
                        <div className="preview-foot">
                            <Users size={14} /> Pesan dikirim ke{' '}
                            {selected.length} pegawai
                        </div>
                    </Panel>
                </div>
            </form>
        </>
    );
}
function EmployeeView({
    data,
    q,
    setQ,
    go,
}: {
    data: Page<Employee>;
    q: string;
    setQ: (v: string) => void;
    go: (u: string) => void;
}) {
    const [open, setOpen] = useState(false);
    const [pendingDelete, setPendingDelete] = useState<Employee | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [editing, setEditing] = useState<Employee | null>(null);
    const [name, setName] = useState('');
    const [job, setJob] = useState('');
    const [phone, setPhone] = useState('');
    const [active, setActive] = useState(true);
    const [messaging, setMessaging] = useState<Employee | null>(null);
    const [message, setMessage] = useState('');
    const [sending, setSending] = useState(false);
    const [messageError, setMessageError] = useState('');
    const reset = () => {
        setOpen(false);
        setEditing(null);
        setName('');
        setJob('');
        setPhone('');
        setActive(true);
    };
    const edit = (x: Employee) => {
        setEditing(x);
        setName(x.name);
        setJob(x.job);
        setPhone(x.phone);
        setActive(x.active);
        setOpen(true);
    };
    const save = (e: React.FormEvent) => {
        e.preventDefault();
        const payload = {
            nama: name,
            jabatan: job,
            nomor_whatsapp: phone,
            is_active: active ? 1 : 0,
        };
        if (editing) {
            router.put(`/employees/${editing.id}`, payload, {
                preserveScroll: true,
                onSuccess: reset,
            });
        } else {
            router.post('/employees', payload, {
                preserveScroll: true,
                onSuccess: reset,
            });
        }
    };
    const openMessage = (x: Employee) => {
        setMessaging(x);
        setMessage('');
        setMessageError('');
    };
    const sendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!messaging || !message.trim()) return;
        setSending(true);
        setMessageError('');
        router.post(
            `/employees/${messaging.id}/messages`,
            { pesan: message },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setMessaging(null);
                    setMessage('');
                },
                onError: (errors) =>
                    setMessageError(errors.pesan || 'Pesan gagal dikirim.'),
                onFinish: () => setSending(false),
            },
        );
    };
    return (
        <>
            <div className="page-heading">
                <div>
                    <h1>Data Pegawai</h1>
                    <p>Data pegawai penerima informasi kegiatan.</p>
                </div>
                <Button
                    onClick={() => {
                        reset();
                        setOpen(true);
                    }}
                >
                    <Plus size={16} /> Tambah Pegawai
                </Button>
            </div>
            <Panel className="full-table-panel">
                <div className="full-table-controls">
                    <span className="table-result">
                        {data.total} pegawai terdaftar
                    </span>
                    <label className="search-box">
                        <Search size={15} />
                        <input
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            onKeyDown={(e) =>
                                e.key === 'Enter' &&
                                go(`/employees?q=${encodeURIComponent(q)}`)
                            }
                            placeholder="Cari pegawai..."
                        />
                    </label>
                </div>
                <div className="table-scroll">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>No</th>
                                <th>Nama</th>
                                <th>Jabatan</th>
                                <th>Nomor WhatsApp</th>
                                <th>Status Aktif</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.data.map((x, i) => (
                                <tr key={x.id}>
                                    <td>{i + 1}</td>
                                    <td className="name-cell">{x.name}</td>
                                    <td>{x.job}</td>
                                    <td>{x.phone}</td>
                                    <td>
                                        <Badge
                                            tone={x.active ? 'green' : 'red'}
                                        >
                                            {x.active ? 'Aktif' : 'Nonaktif'}
                                        </Badge>
                                    </td>
                                    <td>
                                        <button
                                            className="icon-button"
                                            title="Ubah pegawai"
                                            onClick={() => edit(x)}
                                        >
                                            <Edit3 size={15} />
                                        </button>
                                        <button
                                            className="icon-button"
                                            title="Kirim pesan WhatsApp"
                                            disabled={!x.active}
                                            onClick={() => openMessage(x)}
                                        >
                                            <Send size={14} />
                                        </button>
                                        <button
                                            className="icon-button"
                                            title="Hapus pegawai"
                                            onClick={() => setPendingDelete(x)}
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {!data.data.length && (
                        <div className="empty-state">
                            Belum ada data pegawai
                        </div>
                    )}
                </div>
                <div className="table-footer">
                    <span>{data.total} pegawai</span>
                    <Pager page={data} go={go} />
                </div>
            </Panel>
            {pendingDelete && (
                <div className="modal-backdrop">
                    <div
                        className="employee-modal"
                        role="dialog"
                        aria-modal="true"
                    >
                        <div className="modal-heading">
                            <div>
                                <h2>Hapus Pegawai</h2>
                                <p>
                                    {pendingDelete.name} akan dihapus dari
                                    daftar pegawai. Riwayat kegiatan yang memuat
                                    pegawai ini ikut terhapus.
                                </p>
                            </div>
                        </div>
                        <div className="modal-actions">
                            <Button
                                variant="outline"
                                onClick={() => setPendingDelete(null)}
                            >
                                Batal
                            </Button>
                            <Button
                                variant="danger"
                                disabled={deleting}
                                onClick={() => {
                                    setDeleting(true);
                                    router.delete(
                                        `/employees/${pendingDelete.id}`,
                                        {
                                            preserveScroll: true,
                                            onFinish: () => {
                                                setDeleting(false);
                                                setPendingDelete(null);
                                            },
                                        },
                                    );
                                }}
                            >
                                <Trash2 size={15} />{' '}
                                {deleting ? 'Menghapus…' : 'Hapus'}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
            {open && (
                <div className="modal-backdrop">
                    <form className="employee-modal" onSubmit={save}>
                        <div className="modal-heading">
                            <div>
                                <h2>
                                    {editing
                                        ? 'Ubah Pegawai'
                                        : 'Tambah Pegawai'}
                                </h2>
                                <p>Data pegawai dan nomor WhatsApp penerima.</p>
                            </div>
                            <button
                                type="button"
                                className="icon-button"
                                onClick={reset}
                            >
                                <X size={17} />
                            </button>
                        </div>
                        <label>
                            Nama Pegawai{' '}
                            <input
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Nama lengkap"
                            />
                        </label>
                        <label>
                            Jabatan{' '}
                            <input
                                required
                                value={job}
                                onChange={(e) => setJob(e.target.value)}
                                placeholder="Jabatan"
                            />
                        </label>
                        <label>
                            Nomor WhatsApp{' '}
                            <input
                                required
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="0812-xxxx-xxxx"
                            />
                            <small>
                                Format 08xx akan otomatis disimpan sebagai
                                628xx.
                            </small>
                        </label>
                        <label className="modal-check">
                            <input
                                type="checkbox"
                                checked={active}
                                onChange={(e) => setActive(e.target.checked)}
                            />{' '}
                            Pegawai aktif
                        </label>
                        <div className="modal-actions">
                            <Button variant="outline" onClick={reset}>
                                Batal
                            </Button>
                            <Button type="submit">Simpan</Button>
                        </div>
                    </form>
                </div>
            )}
            {messaging && (
                <div className="modal-backdrop">
                    <form className="employee-modal" onSubmit={sendMessage}>
                        <div className="modal-heading">
                            <div>
                                <h2>Kirim Pesan WhatsApp</h2>
                                <p>
                                    Pesan langsung ke {messaging.name} —{' '}
                                    {messaging.phone}.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="icon-button"
                                onClick={() => setMessaging(null)}
                            >
                                <X size={17} />
                            </button>
                        </div>
                        <label>
                            Isi Pesan{' '}
                            <textarea
                                required
                                rows={4}
                                maxLength={1000}
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Tulis pesan..."
                            />
                        </label>
                        {messageError && (
                            <small className="field-error">
                                {messageError}
                            </small>
                        )}
                        <small>
                            Pesan dikirim langsung melalui WhatsApp tanpa
                            menunggu antrean.
                        </small>
                        <div className="modal-actions">
                            <Button
                                variant="outline"
                                onClick={() => setMessaging(null)}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                disabled={sending || !message.trim()}
                            >
                                {sending ? 'Mengirim…' : 'Kirim'}
                            </Button>
                        </div>
                    </form>
                </div>
            )}
        </>
    );
}
function LogView({
    data,
    q,
    setQ,
    go,
}: {
    data: Page<{
        id: number;
        activity: string;
        employee: string;
        phone: string;
        status: Status;
        sent_at: string | null;
    }>;
    q: string;
    setQ: (v: string) => void;
    go: (u: string) => void;
}) {
    return (
        <>
            <div className="page-heading">
                <div>
                    <h1>Riwayat Pesan WhatsApp</h1>
                    <p>Riwayat status pengiriman pesan kegiatan.</p>
                </div>
            </div>
            <Panel className="full-table-panel">
                <div className="full-table-controls">
                    <span className="table-result">Riwayat pengiriman</span>
                    <label className="search-box">
                        <Search size={15} />
                        <input
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            onKeyDown={(e) =>
                                e.key === 'Enter' &&
                                go(`/whatsapp-logs?q=${encodeURIComponent(q)}`)
                            }
                            placeholder="Cari kegiatan atau penerima..."
                        />
                    </label>
                </div>
                <div className="table-scroll">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>No</th>
                                <th>Nama Kegiatan</th>
                                <th>Pegawai Tujuan</th>
                                <th>Nomor WhatsApp</th>
                                <th>Waktu Pengiriman</th>
                                <th>Status WA</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.data.map((x, i) => (
                                <tr key={x.id}>
                                    <td>{i + 1}</td>
                                    <td className="name-cell">{x.activity}</td>
                                    <td>{x.employee}</td>
                                    <td>{x.phone}</td>
                                    <td>{x.sent_at || '—'}</td>
                                    <td>
                                        <Status status={x.status} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {!data.data.length && (
                        <div className="empty-state">
                            Belum ada riwayat pesan
                        </div>
                    )}
                </div>
                <div className="table-footer">
                    <span>{data.total} riwayat pesan</span>
                    <Pager page={data} go={go} />
                </div>
            </Panel>
        </>
    );
}
function DetailView({
    data,
    del,
    resend,
    go,
}: {
    data: Activity;
    del: (id: number) => void;
    resend: (id: number) => void;
    go: (u: string) => void;
}) {
    return (
        <>
            <div className="page-heading">
                <div>
                    <h1>Detail Kegiatan</h1>
                    <p>Informasi lengkap dan status pegawai penerima.</p>
                </div>
                <Button variant="outline" onClick={() => go('/activities')}>
                    <ChevronLeft size={16} /> Kembali
                </Button>
            </div>
            <Panel className="detail-panel">
                <Title
                    title="Informasi Kegiatan"
                    action={<Status status={data.status} />}
                />
                <div className="detail-grid">
                    <Item label="Nama Kegiatan" value={data.name} />
                    <Item label="Kategori" value={data.category_label} />
                    <Item label="Tempat Kegiatan" value={data.place} />
                    <Item label="Tanggal & Jam" value={data.date} />
                    <Item label="Catatan" value={data.notes || '—'} />
                    <Item
                        label="Jumlah Pegawai"
                        value={`${data.employees} pegawai`}
                    />
                </div>
                <div className="detail-actions">
                    <Button onClick={() => resend(data.id)}>
                        <Send size={15} /> Kirim Ulang
                    </Button>
                    <Button
                        variant="outline"
                        onClick={() => go(`/activities/${data.id}/edit`)}
                    >
                        <Edit3 size={15} /> Edit
                    </Button>
                    <Button variant="danger" onClick={() => del(data.id)}>
                        <Trash2 size={15} /> Hapus
                    </Button>
                </div>
            </Panel>
            <Panel className="recipients-panel">
                <Title
                    title="Pegawai Penerima"
                    note="Status pengiriman per pegawai"
                />
                <Recipients rows={data.recipients || []} />
            </Panel>
        </>
    );
}
function ResultView({ data, go }: { data: Activity; go: (u: string) => void }) {
    return (
        <>
            <div className="page-heading">
                <div>
                    <h1>Hasil Pengiriman</h1>
                    <p>Ringkasan penyampaian pesan kegiatan.</p>
                </div>
            </div>
            <div className="success-alert">
                <div className="success-icon">
                    <Check size={19} />
                </div>
                <div>
                    <strong>Kegiatan berhasil disimpan</strong>
                    <p>
                        Pesan WhatsApp diproses untuk {data.employees} pegawai.
                    </p>
                </div>
                <Badge tone="green">Diproses</Badge>
            </div>
            <Panel className="result-panel">
                <Title title="Status Penerima" note={data.name} />
                <Recipients rows={data.recipients || []} />
            </Panel>
            <div className="result-actions">
                <Button
                    variant="outline"
                    onClick={() => go('/activities/create')}
                >
                    Input Kegiatan Lain
                </Button>
                <Button onClick={() => go('/activities')}>
                    <List size={15} /> Lihat Daftar Kegiatan
                </Button>
            </div>
        </>
    );
}
function Recipients({ rows }: { rows: Recipient[] }) {
    return (
        <div className="table-scroll">
            <table className="data-table">
                <thead>
                    <tr>
                        <th>No</th>
                        <th>Nama Pegawai</th>
                        <th>Nomor WhatsApp</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r, i) => (
                        <tr key={r.id}>
                            <td>{i + 1}</td>
                            <td className="name-cell">{r.name}</td>
                            <td>{r.phone}</td>
                            <td>
                                <Status status={r.status} />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {!rows.length && (
                <div className="empty-state">Belum ada penerima</div>
            )}
        </div>
    );
}
function Item({ label, value }: { label: string; value: string }) {
    return (
        <div className="detail-item">
            <span>{label}</span>
            <strong>{value}</strong>
        </div>
    );
}
