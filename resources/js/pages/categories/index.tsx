import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import {
    FolderCheck,
    FolderPlus,
    FolderX,
    Pencil,
    Power,
    Plus,
} from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

type LetterCategory = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    is_active: boolean;
    sort_order: number;
    created_at: string;
    updated_at: string;
};

type PageProps = {
    categories: LetterCategory[];
};

type CategoryForm = {
    name: string;
    description: string;
    sort_order: number;
};

export default function CategoriesIndex({ categories }: PageProps) {
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingCategory, setEditingCategory] =
        useState<LetterCategory | null>(null);

    const form = useForm<CategoryForm>({
        name: '',
        description: '',
        sort_order: 0,
    });

    const openCreateDialog = () => {
        setEditingCategory(null);
        form.reset();
        form.clearErrors();
        setDialogOpen(true);
    };

    const openEditDialog = (category: LetterCategory) => {
        setEditingCategory(category);
        form.setData({
            name: category.name,
            description: category.description ?? '',
            sort_order: category.sort_order,
        });
        form.clearErrors();
        setDialogOpen(true);
    };

    const closeDialog = () => {
        setDialogOpen(false);
        setEditingCategory(null);
        form.reset();
        form.clearErrors();
    };

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (editingCategory) {
            form.put(`/kategori-surat/${editingCategory.id}`, {
                onSuccess: () => closeDialog(),
            });
            return;
        }

        form.post('/kategori-surat', {
            onSuccess: () => closeDialog(),
        });
    };

    const handleToggle = (category: LetterCategory) => {
        const action = category.is_active ? 'menonaktifkan' : 'mengaktifkan';

        if (
            !window.confirm(
                `Apakah Anda yakin ingin ${action} kategori "${category.name}"?`,
            )
        ) {
            return;
        }

        router.patch(`/kategori-surat/${category.id}/toggle`);
    };

    const activeCount = categories.filter(
        (category) => category.is_active,
    ).length;

    const inactiveCount = categories.length - activeCount;

    return (
        <>
            <Head title="Kategori Surat" />

            <div className="page-heading">
                <div>
                    <h1>Kategori Surat</h1>
                    <p>
                        Kelola kategori untuk mengelompokkan surat masuk Balai
                        Bahasa Sulawesi Tenggara.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={openCreateDialog}
                    className="btn btn-primary"
                >
                    <Plus size={15} />
                    Tambah Kategori
                </button>
            </div>

            <div className="stat-row mb-5">
                <div className="panel stat-card">
                    <div className="stat-top">
                        <span>Total Kategori</span>
                        <FolderPlus size={20} />
                    </div>
                    <div className="stat-value">{categories.length}</div>
                    <div className="stat-sub">Seluruh kategori terdaftar</div>
                </div>

                <div className="panel stat-card">
                    <div className="stat-top">
                        <span>Kategori Aktif</span>
                        <FolderCheck size={20} className="text-green-700" />
                    </div>
                    <div className="stat-value">{activeCount}</div>
                    <div className="stat-sub">Kategori siap digunakan</div>
                </div>

                <div className="panel stat-card">
                    <div className="stat-top">
                        <span>Kategori Nonaktif</span>
                        <FolderX size={20} />
                    </div>
                    <div className="stat-value">{inactiveCount}</div>
                    <div className="stat-sub">Kategori tidak digunakan</div>
                </div>
            </div>

            <div className="panel">
                <div className="panel-heading">
                    <div>
                        <h2>Daftar Kategori</h2>
                        <p>
                            Seluruh kategori surat yang terdaftar dalam
                            aplikasi.
                        </p>
                    </div>
                </div>

                <div className="table-scroll">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th className="col-no">No.</th>
                                <th>Nama Kategori</th>
                                <th>Slug</th>
                                <th>Deskripsi</th>
                                <th>Urutan</th>
                                <th>Status</th>
                                <th className="col-action">Aksi</th>
                            </tr>
                        </thead>

                        <tbody>
                            {categories.map((category, index) => (
                                <tr key={category.id}>
                                    <td className="col-no">{index + 1}</td>

                                    <td>
                                        <span className="font-semibold text-gray-800">
                                            {category.name}
                                        </span>
                                    </td>

                                    <td>
                                        <span className="text-gray-500">
                                            {category.slug}
                                        </span>
                                    </td>

                                    <td>
                                        <span className="text-gray-600">
                                            {category.description || '—'}
                                        </span>
                                    </td>

                                    <td>{category.sort_order}</td>

                                    <td>
                                        {category.is_active ? (
                                            <span className="badge badge-green">
                                                Aktif
                                            </span>
                                        ) : (
                                            <span className="badge badge-neutral">
                                                Nonaktif
                                            </span>
                                        )}
                                    </td>

                                    <td>
                                        <div className="row-actions">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openEditDialog(category)
                                                }
                                                className="icon-button"
                                                title="Edit kategori"
                                            >
                                                <Pencil size={15} />
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleToggle(category)
                                                }
                                                className="icon-button"
                                                title={
                                                    category.is_active
                                                        ? 'Nonaktifkan kategori'
                                                        : 'Aktifkan kategori'
                                                }
                                            >
                                                <Power size={15} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {categories.length === 0 && (
                        <div className="empty-state">
                            <FolderPlus
                                size={28}
                                className="mx-auto mb-2 text-gray-400"
                            />
                            <p>Belum ada kategori surat.</p>
                            <p className="mt-1 text-xs text-gray-500">
                                Tambahkan kategori pertama untuk mulai
                                mengelompokkan surat masuk.
                            </p>
                        </div>
                    )}
                </div>

                <div className="table-footer">
                    <span>Menampilkan {categories.length} kategori</span>
                </div>
            </div>

            <Dialog
                open={dialogOpen}
                onOpenChange={(open) => {
                    if (!open) {
                        closeDialog();
                    } else {
                        setDialogOpen(true);
                    }
                }}
            >
                <DialogContent className="border-gray-200 bg-white text-gray-900">
                    <DialogHeader>
                        <DialogTitle className="text-gray-900">
                            {editingCategory
                                ? 'Edit Kategori Surat'
                                : 'Tambah Kategori Surat'}
                        </DialogTitle>

                        <DialogDescription className="text-gray-500">
                            {editingCategory
                                ? 'Perbarui informasi kategori surat.'
                                : 'Masukkan informasi untuk membuat kategori surat baru.'}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="mb-2 block text-xs font-semibold text-gray-700">
                                Nama Kategori
                                <span className="ml-1 text-red-500">*</span>
                            </label>

                            <input
                                type="text"
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                placeholder="Contoh: Undangan"
                                maxLength={100}
                                required
                                autoFocus
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                            />

                            {form.errors.name && (
                                <p className="mt-1 text-xs text-red-600">
                                    {form.errors.name}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-xs font-semibold text-gray-700">
                                Deskripsi
                            </label>

                            <textarea
                                value={form.data.description}
                                onChange={(event) =>
                                    form.setData(
                                        'description',
                                        event.target.value,
                                    )
                                }
                                placeholder="Masukkan deskripsi kategori (opsional)"
                                rows={3}
                                maxLength={500}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                            />

                            {form.errors.description && (
                                <p className="mt-1 text-xs text-red-600">
                                    {form.errors.description}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-xs font-semibold text-gray-700">
                                Urutan Tampilan
                                <span className="ml-1 text-red-500">*</span>
                            </label>

                            <input
                                type="number"
                                min={0}
                                step={1}
                                value={form.data.sort_order}
                                onChange={(event) =>
                                    form.setData(
                                        'sort_order',
                                        Number(event.target.value),
                                    )
                                }
                                required
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                            />

                            {form.errors.sort_order && (
                                <p className="mt-1 text-xs text-red-600">
                                    {form.errors.sort_order}
                                </p>
                            )}
                        </div>

                        <DialogFooter>
                            <button
                                type="button"
                                onClick={closeDialog}
                                disabled={form.processing}
                                className="btn btn-outline"
                            >
                                Batal
                            </button>

                            <button
                                type="submit"
                                disabled={form.processing}
                                className="btn btn-primary"
                            >
                                {form.processing
                                    ? 'Menyimpan...'
                                    : editingCategory
                                      ? 'Simpan Perubahan'
                                      : 'Simpan Kategori'}
                            </button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

CategoriesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Kategori Surat',
            href: '/kategori-surat',
        },
    ],
};
