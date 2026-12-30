import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    ArrowLeft,
    Building2,
    CalendarDays,
    Clock3,
    Download,
    FileText,
    History,
    Paperclip,
    Phone,
    UserRound,
} from 'lucide-react';
import type { Auth } from '@/types';

type Letter = {
    id: number;
    registration_number: string;
    letter_number: string | null;
    received_at: string;
    sender_name: string;
    sender_agency: string | null;
    sender_phone: string | null;
    notification_consent: boolean;
    subject: string;
    description: string | null;
    letter_category_id: number;
    source: string;
    administrative_status: string;
    follow_up_status: string;
    verified_by: number | null;
    verified_at: string | null;
    created_by: number | null;
    notes: string | null;
    created_at: string;
    updated_at: string;
    category_name: string | null;
    creator_name: string | null;
    verifier_name: string | null;
};

type Attachment = {
    id: number;
    original_name: string;
    mime_type: string;
    file_size: number;
    document_type: string;
};

type Forwarding = {
    id: number;
    recipient: string;
    forwarded_at: string;
    notes: string | null;
    forwarded_by_name: string | null;
};

type ActivityHistory = {
    id: number;
    status_type: string;
    old_status: string | null;
    new_status: string;
    notes: string | null;
    created_at: string;
    changed_by_name: string | null;
};

type LetterNotification = {
    id: number;
    parent_notification_id: number | null;
    phone_number: string;
    message: string;
    type: string;
    provider: string | null;
    status: 'menunggu' | 'terkirim' | 'gagal' | 'dilewati';
    response: string | null;
    sent_at: string | null;
    created_at: string;
    can_resend: boolean;
};

type PageProps = {
    auth: Auth;
    letter: Letter;
    attachments: Attachment[];
    forwardings: Forwarding[];
    activityHistories: ActivityHistory[];
    notifications: LetterNotification[];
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

const notificationLabels: Record<string, string> = {
    menunggu: 'Menunggu pengiriman',
    terkirim: 'Berhasil dikirim',
    gagal: 'Gagal dikirim',
    dilewati: 'Dilewati',
};

const notificationBadges: Record<string, string> = {
    menunggu: 'badge-amber',
    terkirim: 'badge-green',
    gagal: 'badge-red',
    dilewati: 'badge-neutral',
};

const notificationTypeLabels: Record<string, string> = {
    receipt: 'Pemberitahuan penerimaan',
    administrative: 'Perubahan status administrasi',
    follow_up: 'Perubahan status tindak lanjut',
    manual_resend: 'Pengiriman ulang manual',
};

function formatDateTime(date: string | null) {
    if (!date) return '-';

    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Makassar',
    }).format(new Date(date));
}

function formatFileSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function SectionHeading({
    title,
    description,
}: {
    title: string;
    description?: string;
}) {
    return (
        <div className="panel-heading">
            <div>
                <h2>{title}</h2>
                {description && <p>{description}</p>}
            </div>
        </div>
    );
}

function InfoItem({
    label,
    value,
}: {
    label: string;
    value: string | null | undefined;
}) {
    return (
        <div className="min-w-0">
            <p className="mb-1 text-xs text-gray-500">{label}</p>
            <p className="text-sm font-medium break-words whitespace-pre-wrap text-gray-800">
                {value || '-'}
            </p>
        </div>
    );
}

export default function IncomingLetterShow() {
    const page = usePage<PageProps>();

    const {
        auth,
        letter,
        attachments,
        forwardings,
        activityHistories,
        notifications,
    } = page.props;

    const queryParams = new URLSearchParams(page.url.split('?')[1] ?? '');
    const returnTo = queryParams.get('return_to');

    const isValidReturnUrl =
        returnTo !== null &&
        (/^\/surat-masuk(?:\?.*)?$/.test(returnTo) ||
            /^\/surat-masuk\/arsip(?:\?.*)?$/.test(returnTo) ||
            /^\/laporan(?:\?.*)?$/.test(returnTo) ||
            /^\/dashboard(?:\?.*)?$/);

    const backUrl = isValidReturnUrl ? returnTo : '/surat-masuk';

    const canManageLetters =
        auth.user.role === 'admin' || auth.user.role === 'sekretariat';

    const [isVerifyDialogOpen, setIsVerifyDialogOpen] = useState(false);

    const [verificationStatus, setVerificationStatus] = useState<
        'terverifikasi' | 'perlu_perbaikan'
    >('terverifikasi');

    const [verificationNotes, setVerificationNotes] = useState('');

    const [isSubmitting, setIsSubmitting] = useState(false);

    const [isForwardDialogOpen, setIsForwardDialogOpen] = useState(false);

    const [forwardRecipient, setForwardRecipient] = useState('');

    const [forwardNotes, setForwardNotes] = useState('');

    const [isFollowUpDialogOpen, setIsFollowUpDialogOpen] = useState(false);

    const [followUpStatus, setFollowUpStatus] = useState<
        'sedang_diproses' | 'selesai'
    >('sedang_diproses');

    const [followUpNotes, setFollowUpNotes] = useState('');

    const handleVerify = () => {
        setIsSubmitting(true);

        router.post(
            `/surat-masuk/${letter.id}/verifikasi`,
            {
                administrative_status: verificationStatus,
                notes: verificationNotes || null,
            },
            {
                onSuccess: () => {
                    setIsVerifyDialogOpen(false);
                    setVerificationNotes('');
                },
                onFinish: () => {
                    setIsSubmitting(false);
                },
            },
        );
    };

    const handleForward = () => {
        if (!forwardRecipient.trim()) return;

        setIsSubmitting(true);

        router.post(
            `/surat-masuk/${letter.id}/teruskan`,
            {
                recipient: forwardRecipient,
                notes: forwardNotes || null,
            },
            {
                onSuccess: () => {
                    setIsForwardDialogOpen(false);
                    setForwardRecipient('');
                    setForwardNotes('');
                },
                onFinish: () => {
                    setIsSubmitting(false);
                },
            },
        );
    };

    const handleUpdateFollowUp = () => {
        setIsSubmitting(true);

        router.patch(
            `/surat-masuk/${letter.id}/status-tindak-lanjut`,
            {
                follow_up_status: followUpStatus,
                notes: followUpNotes || null,
            },
            {
                onSuccess: () => {
                    setIsFollowUpDialogOpen(false);
                    setFollowUpNotes('');
                },
                onFinish: () => {
                    setIsSubmitting(false);
                },
            },
        );
    };

    const handleResendNotification = (notificationId: number) => {
        if (isSubmitting) return;

        setIsSubmitting(true);

        router.post(
            `/notifikasi-surat/${notificationId}/resend`,
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setIsSubmitting(false);
                },
            },
        );
    };

    return (
        <>
            <Head title={`Detail ${letter.registration_number}`} />

            <div className="page-content">
                <div className="page-heading">
                    <div>
                        <div className="mb-2">
                            <Link
                                href={backUrl}
                                className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800"
                            >
                                <ArrowLeft size={14} />
                                Kembali ke daftar surat
                            </Link>
                        </div>

                        <h1>Detail Surat Masuk</h1>
                        <p>
                            Informasi lengkap dan riwayat pengelolaan surat
                            masuk.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {canManageLetters &&
                            letter.follow_up_status === 'belum_diteruskan' &&
                            letter.administrative_status !==
                                'terverifikasi' && (
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={() => {
                                        setVerificationStatus('terverifikasi');
                                        setVerificationNotes('');
                                        setIsVerifyDialogOpen(true);
                                    }}
                                >
                                    Verifikasi Surat
                                </button>
                            )}

                        {canManageLetters &&
                            letter.administrative_status === 'terverifikasi' &&
                            letter.follow_up_status === 'belum_diteruskan' && (
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={() => {
                                        setForwardRecipient('');
                                        setForwardNotes('');
                                        setIsForwardDialogOpen(true);
                                    }}
                                >
                                    Teruskan Surat
                                </button>
                            )}

                        {canManageLetters &&
                            ['sudah_diteruskan', 'sedang_diproses'].includes(
                                letter.follow_up_status,
                            ) && (
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={() => {
                                        setFollowUpStatus(
                                            letter.follow_up_status ===
                                                'sudah_diteruskan'
                                                ? 'sedang_diproses'
                                                : 'selesai',
                                        );
                                        setFollowUpNotes('');
                                        setIsFollowUpDialogOpen(true);
                                    }}
                                >
                                    Perbarui Status
                                </button>
                            )}

                        <span
                            className={`badge ${
                                administrativeBadge[
                                    letter.administrative_status
                                ] ?? 'badge-neutral'
                            }`}
                        >
                            {administrativeLabels[
                                letter.administrative_status
                            ] ?? letter.administrative_status}
                        </span>

                        <span
                            className={`badge ${
                                followUpBadge[letter.follow_up_status] ??
                                'badge-neutral'
                            }`}
                        >
                            {followUpLabels[letter.follow_up_status] ??
                                letter.follow_up_status}
                        </span>
                    </div>
                </div>

                <div className="panel mb-5">
                    <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                        <div>
                            <p className="mb-1 text-xs text-gray-500">
                                Nomor Registrasi
                            </p>
                            <h2 className="text-xl font-bold text-gray-900">
                                {letter.registration_number}
                            </h2>
                            <p className="mt-1 text-xs text-gray-500">
                                Diterima pada{' '}
                                {formatDateTime(letter.received_at)}
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <span className="badge badge-neutral">
                                {letter.source === 'portal'
                                    ? 'Portal'
                                    : 'Manual'}
                            </span>
                            <span className="badge badge-navy">
                                {letter.category_name || 'Tanpa kategori'}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                    <div className="panel">
                        <SectionHeading
                            title="Informasi Surat"
                            description="Identitas dan klasifikasi surat yang diterima."
                        />

                        <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2">
                            <InfoItem
                                label="Nomor Registrasi"
                                value={letter.registration_number}
                            />
                            <InfoItem
                                label="Nomor Surat"
                                value={letter.letter_number}
                            />
                            <InfoItem
                                label="Kategori Surat"
                                value={letter.category_name}
                            />
                            <InfoItem
                                label="Sumber Surat"
                                value={
                                    letter.source === 'portal'
                                        ? 'Portal'
                                        : 'Manual'
                                }
                            />
                            <InfoItem
                                label="Tanggal Diterima"
                                value={formatDateTime(letter.received_at)}
                            />
                            <InfoItem
                                label="Petugas Pencatat"
                                value={letter.creator_name}
                            />
                        </div>
                    </div>

                    <div className="panel">
                        <SectionHeading
                            title="Informasi Pengirim"
                            description="Data pihak yang menyampaikan surat."
                        />

                        <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2">
                            <div className="flex items-start gap-3">
                                <UserRound
                                    size={17}
                                    className="mt-0.5 text-gray-400"
                                />
                                <InfoItem
                                    label="Nama Pengirim"
                                    value={letter.sender_name}
                                />
                            </div>

                            <div className="flex items-start gap-3">
                                <Building2
                                    size={17}
                                    className="mt-0.5 text-gray-400"
                                />
                                <InfoItem
                                    label="Instansi"
                                    value={letter.sender_agency}
                                />
                            </div>

                            <div className="flex items-start gap-3">
                                <Phone
                                    size={17}
                                    className="mt-0.5 text-gray-400"
                                />
                                <InfoItem
                                    label="Nomor Telepon"
                                    value={letter.sender_phone}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="panel mt-5">
                    <SectionHeading
                        title="Isi Surat"
                        description="Perihal, deskripsi, dan catatan terkait surat."
                    />

                    <div className="space-y-5 p-5">
                        <InfoItem
                            label="Perihal Surat"
                            value={letter.subject}
                        />

                        <div>
                            <p className="mb-2 text-xs text-gray-500">
                                Deskripsi / Ringkasan Surat
                            </p>
                            <div className="rounded border border-gray-200 bg-gray-50 p-4 text-sm leading-relaxed whitespace-pre-wrap text-gray-700">
                                {letter.description || 'Tidak ada deskripsi.'}
                            </div>
                        </div>

                        <div>
                            <p className="mb-2 text-xs text-gray-500">
                                Catatan Sekretariat
                            </p>
                            <div className="rounded border border-gray-200 bg-gray-50 p-4 text-sm leading-relaxed whitespace-pre-wrap text-gray-700">
                                {letter.notes || 'Tidak ada catatan.'}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="panel mt-5">
                    <SectionHeading
                        title="Lampiran Surat"
                        description={`${attachments.length} berkas terlampir.`}
                    />

                    <div className="p-5">
                        {attachments.length > 0 ? (
                            <div className="space-y-3">
                                {attachments.map((attachment) => (
                                    <div
                                        key={attachment.id}
                                        className="flex flex-wrap items-center justify-between gap-3 rounded border border-gray-200 p-3"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <div className="rounded bg-gray-100 p-2">
                                                <FileText
                                                    size={20}
                                                    className="text-gray-500"
                                                />
                                            </div>

                                            <div className="min-w-0">
                                                <p className="text-sm font-medium break-all text-gray-800">
                                                    {attachment.original_name}
                                                </p>
                                                <p className="mt-1 text-xs text-gray-500">
                                                    {attachment.mime_type} ·{' '}
                                                    {formatFileSize(
                                                        attachment.file_size,
                                                    )}
                                                </p>
                                            </div>
                                        </div>

                                        {canManageLetters && (
                                            <a
                                                href={`/lampiran-surat/${attachment.id}/unduh`}
                                                className="btn btn-outline btn-sm"
                                            >
                                                <Download size={13} />
                                                Unduh
                                            </a>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="empty-state">
                                <Paperclip
                                    size={24}
                                    className="mx-auto mb-2 text-gray-400"
                                />
                                <p>Belum ada lampiran untuk surat ini.</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-2">
                    <div className="panel">
                        <SectionHeading
                            title="Riwayat Penerusan"
                            description="Daftar penerusan surat kepada pihak terkait."
                        />

                        <div className="p-5">
                            {forwardings.length > 0 ? (
                                <div className="space-y-4">
                                    {forwardings.map((forwarding) => (
                                        <div
                                            key={forwarding.id}
                                            className="relative border-l-2 border-gray-200 pb-2 pl-4"
                                        >
                                            <div className="absolute top-1 -left-[5px] h-2 w-2 rounded-full bg-green-700" />

                                            <p className="text-sm font-semibold text-gray-800">
                                                Diteruskan kepada{' '}
                                                {forwarding.recipient}
                                            </p>

                                            <p className="mt-1 text-xs text-gray-500">
                                                {formatDateTime(
                                                    forwarding.forwarded_at,
                                                )}
                                            </p>

                                            <p className="mt-1 text-xs text-gray-500">
                                                Oleh:{' '}
                                                {forwarding.forwarded_by_name ||
                                                    'Tidak diketahui'}
                                            </p>

                                            {forwarding.notes && (
                                                <p className="mt-2 text-sm whitespace-pre-wrap text-gray-600">
                                                    {forwarding.notes}
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="empty-state">
                                    <p>Surat belum pernah diteruskan.</p>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="panel">
                        <SectionHeading
                            title="Riwayat Status"
                            description="Catatan perubahan status administrasi dan tindak lanjut."
                        />

                        <div className="p-5">
                            {activityHistories.length > 0 ? (
                                <div className="space-y-4">
                                    {activityHistories.map((history) => (
                                        <div
                                            key={history.id}
                                            className="relative border-l-2 border-gray-200 pb-2 pl-4"
                                        >
                                            <div className="absolute top-1 -left-[5px] h-2 w-2 rounded-full bg-blue-700" />

                                            <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                                                {history.status_type ===
                                                'administrative'
                                                    ? 'Administrasi'
                                                    : 'Tindak Lanjut'}
                                            </p>

                                            <p className="mt-1 text-sm font-semibold text-gray-800">
                                                {history.old_status
                                                    ? `${history.old_status.replaceAll('_', ' ')} → `
                                                    : ''}
                                                {history.new_status.replaceAll(
                                                    '_',
                                                    ' ',
                                                )}
                                            </p>

                                            <p className="mt-1 text-xs text-gray-500">
                                                {formatDateTime(
                                                    history.created_at,
                                                )}
                                                {' · '}
                                                {history.changed_by_name ||
                                                    'Tidak diketahui'}
                                            </p>

                                            {history.notes && (
                                                <p className="mt-2 text-sm whitespace-pre-wrap text-gray-600">
                                                    {history.notes}
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="empty-state">
                                    <History
                                        size={24}
                                        className="mx-auto mb-2 text-gray-400"
                                    />
                                    <p>Belum ada riwayat perubahan status.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {canManageLetters && (
                    <div className="panel mt-5">
                        <SectionHeading
                            title="Riwayat Notifikasi WhatsApp"
                            description="Riwayat pemberitahuan status surat kepada pengirim."
                        />

                        <div className="p-5">
                            {notifications.length > 0 ? (
                                <div className="space-y-4">
                                    {notifications.map((notification) => (
                                        <div
                                            key={notification.id}
                                            className="rounded-lg border border-gray-200 p-4"
                                        >
                                            <div className="flex flex-wrap items-start justify-between gap-3">
                                                <div>
                                                    <p className="text-sm font-semibold text-gray-800">
                                                        {notificationTypeLabels[
                                                            notification.type
                                                        ] ?? notification.type}
                                                    </p>

                                                    <p className="mt-1 text-xs text-gray-500">
                                                        {
                                                            notification.phone_number
                                                        }
                                                    </p>
                                                </div>

                                                <span
                                                    className={`badge ${
                                                        notificationBadges[
                                                            notification.status
                                                        ] ?? 'badge-neutral'
                                                    }`}
                                                >
                                                    {notificationLabels[
                                                        notification.status
                                                    ] ?? notification.status}
                                                </span>
                                            </div>

                                            <div className="mt-3 rounded border border-gray-100 bg-gray-50 p-3">
                                                <p className="text-xs leading-relaxed whitespace-pre-wrap text-gray-700">
                                                    {notification.message}
                                                </p>
                                            </div>

                                            <div className="mt-3 space-y-1 text-xs text-gray-500">
                                                <p>
                                                    Dibuat:{' '}
                                                    {formatDateTime(
                                                        notification.created_at,
                                                    )}
                                                </p>

                                                {notification.sent_at && (
                                                    <p>
                                                        Dikirim:{' '}
                                                        {formatDateTime(
                                                            notification.sent_at,
                                                        )}
                                                    </p>
                                                )}

                                                {notification.response && (
                                                    <p className="break-words">
                                                        Respons provider:{' '}
                                                        {notification.response}
                                                    </p>
                                                )}
                                            </div>

                                            {notification.parent_notification_id && (
                                                <p className="mt-2 text-xs text-gray-500">
                                                    Ini merupakan percobaan
                                                    pengiriman ulang.
                                                </p>
                                            )}

                                            {notification.can_resend && (
                                                <div className="mt-3">
                                                    <button
                                                        type="button"
                                                        className="btn btn-outline btn-sm"
                                                        disabled={isSubmitting}
                                                        onClick={() =>
                                                            handleResendNotification(
                                                                notification.id,
                                                            )
                                                        }
                                                    >
                                                        {isSubmitting
                                                            ? 'Memproses...'
                                                            : 'Kirim Ulang'}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="empty-state">
                                    <p>
                                        Belum ada riwayat notifikasi WhatsApp
                                        untuk surat ini.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                <div className="panel mt-5 mb-8">
                    <SectionHeading title="Informasi Pencatatan" />

                    <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-3">
                        <div className="flex items-start gap-3">
                            <CalendarDays
                                size={17}
                                className="mt-0.5 text-gray-400"
                            />
                            <InfoItem
                                label="Dibuat pada"
                                value={formatDateTime(letter.created_at)}
                            />
                        </div>

                        <div className="flex items-start gap-3">
                            <Clock3
                                size={17}
                                className="mt-0.5 text-gray-400"
                            />
                            <InfoItem
                                label="Terakhir diperbarui"
                                value={formatDateTime(letter.updated_at)}
                            />
                        </div>

                        <div className="flex items-start gap-3">
                            <UserRound
                                size={17}
                                className="mt-0.5 text-gray-400"
                            />
                            <InfoItem
                                label="Diverifikasi oleh"
                                value={
                                    letter.verifier_name
                                        ? `${letter.verifier_name} (${formatDateTime(letter.verified_at)})`
                                        : 'Belum diverifikasi'
                                }
                            />
                        </div>
                    </div>
                </div>
            </div>

            {isVerifyDialogOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
                        <div className="border-b px-5 py-4">
                            <h2 className="text-base font-semibold text-gray-800">
                                Verifikasi Surat
                            </h2>
                            <p className="mt-1 text-xs text-gray-500">
                                Tentukan hasil pemeriksaan administrasi surat.
                            </p>
                        </div>

                        <div className="space-y-4 p-5">
                            <div>
                                <label className="mb-2 block text-xs font-medium text-gray-700">
                                    Hasil verifikasi
                                </label>

                                <select
                                    value={verificationStatus}
                                    onChange={(event) =>
                                        setVerificationStatus(
                                            event.target.value as
                                                | 'terverifikasi'
                                                | 'perlu_perbaikan',
                                        )
                                    }
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                >
                                    <option value="terverifikasi">
                                        Terverifikasi
                                    </option>
                                    <option value="perlu_perbaikan">
                                        Perlu perbaikan
                                    </option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-xs font-medium text-gray-700">
                                    Catatan verifikasi
                                </label>

                                <textarea
                                    value={verificationNotes}
                                    onChange={(event) =>
                                        setVerificationNotes(event.target.value)
                                    }
                                    rows={4}
                                    placeholder="Tambahkan catatan jika diperlukan..."
                                    className="w-full resize-none rounded-md border border-gray-300 px-3 py-2 text-sm"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 border-t px-5 py-4">
                            <button
                                type="button"
                                className="btn btn-outline"
                                disabled={isSubmitting}
                                onClick={() => setIsVerifyDialogOpen(false)}
                            >
                                Batal
                            </button>

                            <button
                                type="button"
                                className="btn btn-primary"
                                disabled={isSubmitting}
                                onClick={handleVerify}
                            >
                                {isSubmitting
                                    ? 'Menyimpan...'
                                    : 'Simpan Verifikasi'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isForwardDialogOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
                        <div className="border-b px-5 py-4">
                            <h2 className="text-base font-semibold text-gray-800">
                                Teruskan Surat
                            </h2>
                            <p className="mt-1 text-xs text-gray-500">
                                Tentukan pimpinan atau unit kerja tujuan
                                penerusan surat.
                            </p>
                        </div>

                        <div className="space-y-4 p-5">
                            <div>
                                <label className="mb-2 block text-xs font-medium text-gray-700">
                                    Tujuan penerusan
                                </label>

                                <input
                                    type="text"
                                    value={forwardRecipient}
                                    onChange={(event) =>
                                        setForwardRecipient(event.target.value)
                                    }
                                    placeholder="Contoh: Kepala Balai Bahasa Sulawesi Tenggara"
                                    maxLength={150}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-xs font-medium text-gray-700">
                                    Catatan penerusan
                                </label>

                                <textarea
                                    value={forwardNotes}
                                    onChange={(event) =>
                                        setForwardNotes(event.target.value)
                                    }
                                    rows={4}
                                    placeholder="Tambahkan catatan penerusan jika diperlukan..."
                                    className="w-full resize-none rounded-md border border-gray-300 px-3 py-2 text-sm"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 border-t px-5 py-4">
                            <button
                                type="button"
                                className="btn btn-outline"
                                disabled={isSubmitting}
                                onClick={() => setIsForwardDialogOpen(false)}
                            >
                                Batal
                            </button>

                            <button
                                type="button"
                                className="btn btn-primary"
                                disabled={
                                    isSubmitting || !forwardRecipient.trim()
                                }
                                onClick={handleForward}
                            >
                                {isSubmitting
                                    ? 'Menyimpan...'
                                    : 'Teruskan Surat'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isFollowUpDialogOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
                        <div className="border-b px-5 py-4">
                            <h2 className="text-base font-semibold text-gray-800">
                                Perbarui Status Tindak Lanjut
                            </h2>
                            <p className="mt-1 text-xs text-gray-500">
                                Perbarui perkembangan penanganan surat.
                            </p>
                        </div>

                        <div className="space-y-4 p-5">
                            <div>
                                <label className="mb-2 block text-xs font-medium text-gray-700">
                                    Status tindak lanjut
                                </label>

                                <select
                                    value={followUpStatus}
                                    onChange={(event) =>
                                        setFollowUpStatus(
                                            event.target.value as
                                                | 'sedang_diproses'
                                                | 'selesai',
                                        )
                                    }
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                                >
                                    {letter.follow_up_status ===
                                        'sudah_diteruskan' && (
                                        <>
                                            <option value="sedang_diproses">
                                                Sedang diproses
                                            </option>
                                            <option value="selesai">
                                                Selesai
                                            </option>
                                        </>
                                    )}

                                    {letter.follow_up_status ===
                                        'sedang_diproses' && (
                                        <option value="selesai">Selesai</option>
                                    )}
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-xs font-medium text-gray-700">
                                    Catatan tindak lanjut
                                </label>

                                <textarea
                                    value={followUpNotes}
                                    onChange={(event) =>
                                        setFollowUpNotes(event.target.value)
                                    }
                                    rows={4}
                                    placeholder="Tambahkan catatan perkembangan penanganan surat..."
                                    className="w-full resize-none rounded-md border border-gray-300 px-3 py-2 text-sm"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 border-t px-5 py-4">
                            <button
                                type="button"
                                className="btn btn-outline"
                                disabled={isSubmitting}
                                onClick={() => setIsFollowUpDialogOpen(false)}
                            >
                                Batal
                            </button>

                            <button
                                type="button"
                                className="btn btn-primary"
                                disabled={isSubmitting}
                                onClick={handleUpdateFollowUp}
                            >
                                {isSubmitting
                                    ? 'Menyimpan...'
                                    : 'Simpan Status'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

IncomingLetterShow.layout = {
    breadcrumbs: [
        {
            title: 'Surat Masuk',
            href: '/surat-masuk',
        },
        {
            title: 'Detail Surat',
            href: '#',
        },
    ],
};
