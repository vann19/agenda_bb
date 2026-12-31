import { useEffect, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    CalendarDays,
    ChevronDown,
    ChevronRight,
    LogOut,
    Menu,
    X,
} from 'lucide-react';
import type { Auth } from '@/types/auth';

type OfficeLayoutProps = {
    children: React.ReactNode;
};

type PageProps = {
    auth: Auth;
};

type NavItem = {
    name: string;
    href: string;
    icon: string;
};

const agendaMenu: NavItem[] = [
    { name: 'Dashboard', href: '/dashboard', icon: 'dashboard' },
    {
        name: 'Input Kegiatan',
        href: '/activities/create',
        icon: 'edit_calendar',
    },
    { name: 'Daftar Kegiatan', href: '/activities', icon: 'list_alt' },
    { name: 'Data Pegawai', href: '/employees', icon: 'group' },
    { name: 'Riwayat Pesan WhatsApp', href: '/whatsapp-logs', icon: 'history' },
];

const letterMenu: NavItem[] = [
    { name: 'Surat Masuk', href: '/surat-masuk', icon: 'mail' },
    { name: 'Arsip Surat', href: '/surat-masuk/arsip', icon: 'archive' },
    { name: 'Laporan', href: '/laporan', icon: 'assessment' },
];

const adminMenu: NavItem[] = [
    { name: 'Kategori Surat', href: '/kategori-surat', icon: 'category' },
];

function getPageTitle(path: string): string {
    if (path === '/dashboard') return 'Dashboard';
    if (path === '/activities/create') return 'Input Kegiatan';
    if (path === '/activities') return 'Daftar Kegiatan';
    if (path.startsWith('/activities/')) return 'Detail Kegiatan';
    if (path === '/employees') return 'Data Pegawai';
    if (path === '/whatsapp-logs') return 'Riwayat Pesan WhatsApp';
    if (path === '/surat-masuk') return 'Surat Masuk';
    if (path === '/surat-masuk/arsip') return 'Arsip Surat';
    if (path === '/surat-masuk/tambah') return 'Tambah Surat Masuk';
    if (path.startsWith('/surat-masuk/')) return 'Detail Surat';
    if (path === '/laporan') return 'Laporan';
    if (path === '/kategori-surat') return 'Kategori Surat';

    return 'Agenda Kantor';
}

function isActive(path: string, href: string): boolean {
    if (href === '/activities') {
        return (
            path === '/activities' ||
            (path.startsWith('/activities/') && path !== '/activities/create')
        );
    }

    if (href === '/surat-masuk') {
        return (
            path === '/surat-masuk' ||
            (path.startsWith('/surat-masuk/') &&
                path !== '/surat-masuk/arsip' &&
                path !== '/surat-masuk/tambah')
        );
    }

    return path === href;
}

function SidebarMenu({
    items,
    path,
    onNavigate,
}: {
    items: NavItem[];
    path: string;
    onNavigate?: () => void;
}) {
    return (
        <nav className="side-nav">
            {items.map((item) => (
                <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={`nav-item ${isActive(path, item.href) ? 'active' : ''}`}
                >
                    <span
                        className="material-symbols-outlined"
                        aria-hidden="true"
                        style={{ fontSize: 18 }}
                    >
                        {item.icon}
                    </span>
                    <span>{item.name}</span>
                </Link>
            ))}
        </nav>
    );
}

export default function OfficeLayout({ children }: OfficeLayoutProps) {
    const page = usePage<PageProps>();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const profileMenuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!profileMenuOpen) return;

        function handlePointerDown(event: PointerEvent) {
            if (
                event.target instanceof Node &&
                !profileMenuRef.current?.contains(event.target)
            ) {
                setProfileMenuOpen(false);
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setProfileMenuOpen(false);
            }
        }

        document.addEventListener('pointerdown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('pointerdown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [profileMenuOpen]);
    const { auth } = page.props;

    const path = page.url.split('?')[0];
    const screen = getPageTitle(path);
    const user = auth.user;
    const initial = user.name.charAt(0).toUpperCase();

    return (
        <div className="office-app">
            <aside className="sidebar">
                <div className="brand">
                    <div className="brand-mark">
                        <span
                            className="material-symbols-outlined"
                            aria-hidden="true"
                        >
                            account_balance
                        </span>
                    </div>
                    <div>
                        <strong>Agenda dan Surat</strong>
                        <small>Balai Bahasa Provinsi Sultra</small>
                    </div>
                </div>

                <div className="sidebar-navigation">
                    <div className="nav-label">MENU UTAMA</div>
                    <SidebarMenu items={agendaMenu} path={path} />

                    <div className="nav-label">PERSURATAN</div>
                    <SidebarMenu items={letterMenu} path={path} />

                    {user.role === 'admin' && (
                        <>
                            <div className="nav-label">ADMINISTRASI</div>
                            <SidebarMenu items={adminMenu} path={path} />
                        </>
                    )}
                </div>

                <div className="sidebar-bottom">
                    <div className="instansi-mini">
                        <span
                            className="material-symbols-outlined"
                            aria-hidden="true"
                        >
                            apartment
                        </span>
                        Balai Bahasa Prov Sultra
                    </div>

                    <div className="side-user">
                        <div className="user-initial">{initial}</div>
                        <div>
                            <strong>{user.name}</strong>
                            <small>{user.role}</small>
                        </div>
                        <button
                            type="button"
                            onClick={() => router.post('/logout')}
                            title="Keluar"
                            aria-label="Keluar"
                        >
                            <LogOut size={16} />
                        </button>
                    </div>
                </div>
            </aside>

            <main className="main-area">
                <header className="topbar">
                    <button
                        type="button"
                        className="mobile-menu-button"
                        onClick={() => setMobileMenuOpen(true)}
                        aria-label="Buka navigasi"
                        aria-expanded={mobileMenuOpen}
                    >
                        <Menu size={21} />
                    </button>
                    <div className="crumb">
                        <Link href="/dashboard" className="crumb-link">
                            Agenda Kantor
                        </Link>
                        <ChevronRight size={14} />
                        <strong aria-current="page">{screen}</strong>
                    </div>

                    <div className="top-actions">
                        <span className="top-date">
                            <CalendarDays size={15} />
                            Agenda Internal
                        </span>
                        <span className="top-divider" />
                        <div className="profile-menu" ref={profileMenuRef}>
                            <button
                                type="button"
                                className="top-user"
                                onClick={() =>
                                    setProfileMenuOpen((open) => !open)
                                }
                                aria-label="Menu profil pengguna"
                                aria-haspopup="true"
                                aria-expanded={profileMenuOpen}
                            >
                                <div className="user-initial">{initial}</div>
                                <span>{user.name}</span>
                                <ChevronDown
                                    size={14}
                                    className={
                                        profileMenuOpen
                                            ? 'profile-chevron-open'
                                            : ''
                                    }
                                />
                            </button>

                            {profileMenuOpen && (
                                <div className="profile-dropdown">
                                    <div className="profile-dropdown-info">
                                        <div className="user-initial">
                                            {initial}
                                        </div>
                                        <div>
                                            <strong>{user.name}</strong>
                                            <small>{user.role}</small>
                                        </div>
                                    </div>

                                    <div className="profile-dropdown-divider" />

                                    <button
                                        type="button"
                                        className="profile-logout"
                                        onClick={() => router.post('/logout')}
                                    >
                                        <LogOut size={16} />
                                        <span>Keluar</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                {mobileMenuOpen && (
                    <>
                        <button
                            type="button"
                            className="mobile-menu-overlay"
                            onClick={() => setMobileMenuOpen(false)}
                            aria-label="Tutup navigasi"
                        />

                        <aside className="mobile-sidebar">
                            <div className="mobile-sidebar-header">
                                <strong>Navigasi</strong>
                                <button
                                    type="button"
                                    onClick={() => setMobileMenuOpen(false)}
                                    aria-label="Tutup navigasi"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="sidebar-navigation">
                                <div className="nav-label">MENU UTAMA</div>
                                <SidebarMenu
                                    items={agendaMenu}
                                    path={path}
                                    onNavigate={() => setMobileMenuOpen(false)}
                                />

                                <div className="nav-label">PERSURATAN</div>
                                <SidebarMenu
                                    items={letterMenu}
                                    path={path}
                                    onNavigate={() => setMobileMenuOpen(false)}
                                />

                                {user.role === 'admin' && (
                                    <>
                                        <div className="nav-label">
                                            ADMINISTRASI
                                        </div>
                                        <SidebarMenu
                                            items={adminMenu}
                                            path={path}
                                            onNavigate={() =>
                                                setMobileMenuOpen(false)
                                            }
                                        />
                                    </>
                                )}
                            </div>

                            <div className="sidebar-bottom">
                                <div className="instansi-mini">
                                    <span
                                        className="material-symbols-outlined"
                                        aria-hidden="true"
                                    >
                                        apartment
                                    </span>
                                    Balai Bahasa Prov Sultra
                                </div>

                                <div className="side-user">
                                    <div className="user-initial">
                                        {initial}
                                    </div>
                                    <div>
                                        <strong>{user.name}</strong>
                                        <small>{user.role}</small>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => router.post('/logout')}
                                        title="Keluar"
                                        aria-label="Keluar"
                                    >
                                        <LogOut size={16} />
                                    </button>
                                </div>
                            </div>
                        </aside>
                    </>
                )}

                <div className="page-content">{children}</div>

                <footer className="app-footer">
                    <span>Balai Bahasa Prov Sultra © 2026</span>
                    <span>Agenda Kantor · Sistem Informasi Internal</span>
                </footer>
            </main>
        </div>
    );
}
