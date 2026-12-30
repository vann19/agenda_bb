import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Paperclip, Save } from 'lucide-react';

type Category = {
    id: number;
    name: string;
};

type PageProps = {
    categories: Category[];
};

type LetterForm = {
    letter_number: string;
    sender_name: string;
    sender_agency: string;
    sender_phone: string;
    subject: string;
    description: string;
    letter_category_id: string;
    notes: string;
    attachment: File | null;
};

export default function IncomingLetterCreate({ categories }: PageProps) {
    const form = useForm<LetterForm>({
        letter_number: '',
        sender_name: '',
        sender_agency: '',
        sender_phone: '',
        subject: '',
        description: '',
        letter_category_id: '',
        notes: '',
        attachment: null,
    });

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        form.post('/surat-masuk', {
            forceFormData: true,
        });
    };

    return (
        <>
            <Head title="Tambah Surat Masuk" />

            <div className="page-heading">
                <div>
                    <div className="mb-2">
                        <Link
                            href="/surat-masuk"
                            className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800"
                        >
                            <ArrowLeft size={14} />
                            Kembali ke daftar surat
                        </Link>
                    </div>

                    <h1>Tambah Surat Masuk</h1>
                    <p>
                        Masukkan informasi surat yang diterima oleh Balai Bahasa
                        Sulawesi Tenggara.
                    </p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
                <div className="panel">
                    <div className="panel-heading">
                        <div>
                            <h2>Informasi Surat</h2>
                            <p>
                                Lengkapi identitas dan informasi utama surat
                                masuk.
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-xs font-semibold text-gray-700">
                                Nomor Surat
                            </label>
                            <input
                                type="text"
                                value={form.data.letter_number}
                                onChange={(event) =>
                                    form.setData(
                                        'letter_number',
                                        event.target.value,
                                    )
                                }
                                placeholder="Masukkan nomor surat"
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                            />
                            {form.errors.letter_number && (
                                <p className="mt-1 text-xs text-red-600">
                                    {form.errors.letter_number}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-xs font-semibold text-gray-700">
                                Kategori Surat
                                <span className="ml-1 text-red-500">*</span>
                            </label>
                            <select
                                value={form.data.letter_category_id}
                                onChange={(event) =>
                                    form.setData(
                                        'letter_category_id',
                                        event.target.value,
                                    )
                                }
                                required
                                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                            >
                                <option value="">Pilih kategori surat</option>
                                {categories.map((category) => (
                                    <option
                                        key={category.id}
                                        value={category.id}
                                    >
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                            {form.errors.letter_category_id && (
                                <p className="mt-1 text-xs text-red-600">
                                    {form.errors.letter_category_id}
                                </p>
                            )}
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-2 block text-xs font-semibold text-gray-700">
                                Perihal Surat
                                <span className="ml-1 text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={form.data.subject}
                                onChange={(event) =>
                                    form.setData('subject', event.target.value)
                                }
                                placeholder="Masukkan perihal surat"
                                required
                                maxLength={255}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                            />
                            {form.errors.subject && (
                                <p className="mt-1 text-xs text-red-600">
                                    {form.errors.subject}
                                </p>
                            )}
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-2 block text-xs font-semibold text-gray-700">
                                Isi atau Ringkasan Surat
                            </label>
                            <textarea
                                value={form.data.description}
                                onChange={(event) =>
                                    form.setData(
                                        'description',
                                        event.target.value,
                                    )
                                }
                                rows={4}
                                placeholder="Tuliskan ringkasan atau keterangan isi surat..."
                                className="w-full resize-y rounded-md border border-gray-300 px-3 py-2 text-sm"
                            />
                            {form.errors.description && (
                                <p className="mt-1 text-xs text-red-600">
                                    {form.errors.description}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                <div className="panel">
                    <div className="panel-heading">
                        <div>
                            <h2>Informasi Pengirim</h2>
                            <p>
                                Masukkan identitas pihak yang mengirimkan surat.
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-xs font-semibold text-gray-700">
                                Nama Pengirim
                                <span className="ml-1 text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={form.data.sender_name}
                                onChange={(event) =>
                                    form.setData(
                                        'sender_name',
                                        event.target.value,
                                    )
                                }
                                placeholder="Nama pengirim"
                                required
                                maxLength={150}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                            />
                            {form.errors.sender_name && (
                                <p className="mt-1 text-xs text-red-600">
                                    {form.errors.sender_name}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-xs font-semibold text-gray-700">
                                Instansi Pengirim
                            </label>
                            <input
                                type="text"
                                value={form.data.sender_agency}
                                onChange={(event) =>
                                    form.setData(
                                        'sender_agency',
                                        event.target.value,
                                    )
                                }
                                placeholder="Nama instansi atau organisasi"
                                maxLength={200}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                            />
                            {form.errors.sender_agency && (
                                <p className="mt-1 text-xs text-red-600">
                                    {form.errors.sender_agency}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-xs font-semibold text-gray-700">
                                Nomor Telepon Pengirim
                            </label>
                            <input
                                type="text"
                                value={form.data.sender_phone}
                                onChange={(event) =>
                                    form.setData(
                                        'sender_phone',
                                        event.target.value,
                                    )
                                }
                                placeholder="Contoh: 081234567890"
                                maxLength={30}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                            />
                            {form.errors.sender_phone && (
                                <p className="mt-1 text-xs text-red-600">
                                    {form.errors.sender_phone}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                <div className="panel">
                    <div className="panel-heading">
                        <div>
                            <h2>Lampiran dan Catatan</h2>
                            <p>
                                Tambahkan dokumen pendukung dan catatan internal
                                jika diperlukan.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-5 p-5">
                        <div>
                            <label className="mb-2 block text-xs font-semibold text-gray-700">
                                Lampiran Surat
                            </label>

                            <div className="flex flex-col gap-2">
                                <label className="flex cursor-pointer items-center gap-3 rounded-md border border-dashed border-gray-300 p-4 hover:bg-gray-50">
                                    <Paperclip
                                        size={20}
                                        className="text-gray-400"
                                    />
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-gray-700">
                                            {form.data.attachment
                                                ? form.data.attachment.name
                                                : 'Pilih dokumen surat'}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            PDF, JPG, JPEG, atau PNG. Maksimal
                                            10 MB.
                                        </p>
                                    </div>
                                    <input
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        className="hidden"
                                        onChange={(event) =>
                                            form.setData(
                                                'attachment',
                                                event.target.files?.[0] ?? null,
                                            )
                                        }
                                    />
                                </label>

                                {form.data.attachment && (
                                    <button
                                        type="button"
                                        className="self-start text-xs text-red-600 hover:underline"
                                        onClick={() =>
                                            form.setData('attachment', null)
                                        }
                                    >
                                        Hapus lampiran
                                    </button>
                                )}
                            </div>

                            {form.errors.attachment && (
                                <p className="mt-1 text-xs text-red-600">
                                    {form.errors.attachment}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-xs font-semibold text-gray-700">
                                Catatan Internal
                            </label>
                            <textarea
                                value={form.data.notes}
                                onChange={(event) =>
                                    form.setData('notes', event.target.value)
                                }
                                rows={3}
                                placeholder="Tambahkan catatan internal jika diperlukan..."
                                className="w-full resize-y rounded-md border border-gray-300 px-3 py-2 text-sm"
                            />
                            {form.errors.notes && (
                                <p className="mt-1 text-xs text-red-600">
                                    {form.errors.notes}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2 pb-6">
                    <Link href="/surat-masuk" className="btn btn-outline">
                        Batal
                    </Link>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={form.processing}
                    >
                        <Save size={14} />
                        {form.processing ? 'Menyimpan...' : 'Simpan Surat'}
                    </button>
                </div>
            </form>
        </>
    );
}

IncomingLetterCreate.layout = {
    breadcrumbs: [
        {
            title: 'Surat Masuk',
            href: '/surat-masuk',
        },
        {
            title: 'Tambah Surat',
            href: '#',
        },
    ],
};
