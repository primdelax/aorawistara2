// src/app/components/AdminPage.tsx
import { useState, useEffect, useMemo } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  ApiError,
  authApi,
  hasPermission,
  formatAccessLabel,
  type AdminUser,
  type PermissionKey,
} from '../lib/api'
import { buildAdminMenuPath, navigateToPath, parseRoute, type AdminMenuKey } from '../lib/router'
import { AdminLogin } from './admin/AdminLogin'
import { AdminDashboard } from './admin/AdminDashboard'
import { AdminProgram } from './admin/AdminProgram'
import { AdminGaleri } from './admin/AdminGaleri'
import { AdminHomepagePhotos } from './admin/AdminHomepagePhotos'
import { AdminFeaturedPrograms } from './admin/AdminFeaturedPrograms'
import { AdminTestimonials } from './admin/AdminTestimonials'
import { AdminPengaturan } from './admin/AdminPengaturan'
import { Logo } from './Logo'
import {
  LayoutDashboard,
  BookOpen,
  Image as ImageIcon,
  Settings,
  LogOut,
  ArrowLeft,
  Images,
  Star,
  MessageSquareQuote,
  Menu,
  X,
} from 'lucide-react'

type MenuKey = AdminMenuKey

interface MenuItem {
  key: MenuKey
  label: string
  icon: typeof LayoutDashboard
  sub: string
  perm?: PermissionKey
}

const MENU: MenuItem[] = [
  { key: 'dashboard',        label: 'Dashboard',        icon: LayoutDashboard,    sub: 'Ringkasan data' },
  { key: 'program',          label: 'Program',          icon: BookOpen,           sub: 'Kelola program & jadwal', perm: 'program' },
  { key: 'foto_homepage',    label: 'Foto Homepage',    icon: Images,             sub: 'Kelola animasi foto Home', perm: 'foto_homepage' },
  { key: 'program_unggulan', label: 'Program Unggulan', icon: Star,               sub: 'Kelola kartu unggulan Home', perm: 'program_unggulan' },
  { key: 'testimoni',        label: 'Testimoni',        icon: MessageSquareQuote, sub: 'Kelola testimoni alumni', perm: 'testimoni' },
  { key: 'galeri',           label: 'Galeri',           icon: ImageIcon,          sub: 'Upload & kelola foto', perm: 'galeri' },
  { key: 'pengaturan',       label: 'Pengaturan',       icon: Settings,           sub: 'Konten web & akun', perm: 'pengaturan' },
]

const TITLES: Record<MenuKey, string> = {
  dashboard:        'Dashboard',
  program:          'Manajemen Program',
  foto_homepage:    'Foto Homepage',
  program_unggulan: 'Program Unggulan',
  testimoni:        'Testimoni Alumni',
  galeri:           'Manajemen Galeri',
  pengaturan:       'Pengaturan Website',
}

const SUBS: Record<MenuKey, string> = {
  dashboard:        'Statistik dan ringkasan website',
  program:          'Tambah, ubah, dan hapus program serta jadwal',
  foto_homepage:    'Kelola foto animasi slideshow Beranda',
  program_unggulan: 'Kelola kartu program unggulan Beranda',
  testimoni:        'Kelola testimoni alumni Beranda',
  galeri:           'Upload, ubah, dan hapus foto galeri publik',
  pengaturan:       'Konfigurasi teks halaman, kontak, dan akun admin',
}

export function AdminPage({ onExit }: { onExit: () => void }) {
  const reduceMotion = useReducedMotion()
  const [loggedIn, setLoggedIn] = useState<boolean>(() => authApi.isLoggedIn())
  const [active, setActive] = useState<MenuKey>(() => parseRoute().adminMenu)
  const [user, setUser] = useState<AdminUser | null>(() => authApi.getUser())
  const [authChecking, setAuthChecking] = useState<boolean>(() => authApi.isLoggedIn())
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRoute()
      if (parsed.page === 'admin' && !parsed.isAdminLoginPath) {
        setActive(parsed.adminMenu)
      }
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (!authApi.isLoggedIn()) {
      setLoggedIn(false)
      setAuthChecking(false)
      navigateToPath('/admin/login', true)
      return
    }
    let alive = true
    setLoggedIn(true)
    setUser(authApi.getUser())
    setAuthChecking(true)
    const parsed = parseRoute()
    if (parsed.isAdminLoginPath || window.location.pathname.replace(/\/+$/, '') === '/admin') {
      navigateToPath(buildAdminMenuPath(parsed.adminMenu), true)
    }
    authApi
      .me()
      .then((fresh) => {
        if (!alive) return
        setUser(fresh)
        setLoggedIn(true)
      })
      .catch((err: unknown) => {
        if (!alive) return
        // Hanya hapus sesi bila token benar-benar tidak valid/ditolak (401/403),
        // bukan saat gangguan koneksi sementara.
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          authApi.logout()
          setLoggedIn(false)
          setUser(null)
          navigateToPath('/admin/login', true)
        }
      })
      .finally(() => {
        if (alive) setAuthChecking(false)
      })
    return () => { alive = false }
  }, [])

  const visibleMenu = useMemo(
    () => MENU.filter((item) => !item.perm || hasPermission(user, item.perm)),
    [user]
  )

  useEffect(() => {
    if (authChecking || !user) return
    if (!visibleMenu.some((m) => m.key === active)) {
      setActive('dashboard')
      if (loggedIn) navigateToPath(buildAdminMenuPath('dashboard'), true)
    }
  }, [visibleMenu, active, authChecking, user, loggedIn])

  const handleLogin = () => {
    const nextUser = authApi.getUser()
    setUser(nextUser)
    setActive('dashboard')
    setLoggedIn(true)
    setAuthChecking(false)
    navigateToPath(buildAdminMenuPath('dashboard'), true)
  }

  const handleLogout = async () => {
    await authApi.logout()
    setLoggedIn(false)
    setUser(null)
    onExit()
  }

  const selectMenu = (key: MenuKey) => {
    setActive(key)
    setSidebarOpen(false)
    navigateToPath(buildAdminMenuPath(key))
  }

  if (!loggedIn) return <AdminLogin onLogin={handleLogin} onBack={onExit} />

  const accessLabel = formatAccessLabel(user?.permissions)

  const sidebarContent = (
    <>
      <div className="p-6 border-b border-white/10 flex items-center justify-between gap-3">
        <div>
          <div className="bg-white inline-block px-3 py-2 rounded-xl">
            <Logo className="h-9" />
          </div>
          <p className="mt-3 text-white/50 text-[11px] uppercase tracking-widest" style={{ fontWeight: 800 }}>
            Admin Panel
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Tutup menu admin"
          className="lg:hidden w-9 h-9 rounded-xl bg-white/10 text-white flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-3 overflow-y-auto" aria-label="Menu panel admin">
        {visibleMenu.map((m) => {
          const Icon = m.icon
          const on = active === m.key
          return (
            <button
              key={m.key}
              type="button"
              onClick={() => selectMenu(m.key)}
              aria-current={on ? 'page' : undefined}
              className={
                'w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all mb-1 text-left ' +
                (on
                  ? 'bg-[#E63946] text-white shadow-lg shadow-[#E63946]/30'
                  : 'text-white/75 hover:bg-white/10 hover:text-white')
              }
              style={{ fontWeight: 700 }}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm truncate">{m.label}</div>
                {on && (
                  <div className="text-white/80 text-xs mt-0.5 truncate" style={{ fontWeight: 400 }}>
                    {m.sub}
                  </div>
                )}
              </div>
            </button>
          )
        })}
      </nav>

      <div className="p-3 border-t border-white/10">
        <div className="px-4 py-3 mb-1 rounded-xl bg-white/5">
          <p className="text-white text-sm truncate" style={{ fontWeight: 800 }}>
            {user?.username ?? user?.name ?? 'Admin'}
          </p>
          <p className="text-white/60 text-xs truncate mt-0.5">{accessLabel}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-white/75 hover:bg-white/10 hover:text-white transition-colors"
          style={{ fontWeight: 700 }}
        >
          <LogOut className="w-5 h-5" />
          <span className="text-sm">Keluar</span>
        </button>
      </div>
    </>
  )

  return (
    <div className="min-h-screen bg-[#F4F6FA] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-[#0A1F44] text-white flex-col shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-[#0A1F44] text-white flex flex-col h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <main className="flex-1 min-w-0 flex flex-col">
        <header className="min-h-20 py-3 bg-white border-b border-[#0A1F44]/10 flex items-center justify-between px-4 sm:px-8 sticky top-0 z-20 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu admin"
              className="lg:hidden w-10 h-10 rounded-xl bg-[#F4F6FA] flex items-center justify-center text-[#0A1F44] shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onExit}
              className="flex items-center gap-1.5 text-[#0A1F44]/70 hover:text-[#E63946] transition-colors shrink-0"
              style={{ fontWeight: 700, fontSize: 14 }}
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Kembali ke Web</span>
            </button>
            <div className="h-8 w-px bg-[#0A1F44]/10 shrink-0 hidden sm:block" />
            <div className="min-w-0">
              <p
                className="text-[#0A1F44]/50 text-[10px] sm:text-xs uppercase tracking-widest truncate"
                style={{ fontWeight: 800 }}
              >
                {SUBS[active]}
              </p>
              <h1
                className="text-[#0A1F44] truncate"
                style={{ fontWeight: 900, fontSize: 'clamp(18px, 2.2vw, 22px)', letterSpacing: '-0.02em' }}
              >
                {TITLES[active]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-full bg-[#E63946] text-white flex items-center justify-center shrink-0"
                style={{ fontWeight: 900, fontSize: 16 }}
              >
                {((user?.username || user?.name || 'A')[0]).toUpperCase()}
              </div>
              <div className="hidden sm:block text-right">
                <p className="text-[#0A1F44] text-sm leading-tight" style={{ fontWeight: 800 }}>
                  {user?.username ?? user?.name ?? 'Admin'}
                </p>
                <p className="text-[#0A1F44]/55 text-xs leading-tight mt-0.5">{accessLabel}</p>
              </div>
            </div>
          </div>
        </header>

        <motion.div
          key={active}
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1 p-4 sm:p-8"
        >
          {active === 'dashboard' && <AdminDashboard user={user} onNavigate={(k) => selectMenu(k as MenuKey)} />}
          {active === 'program' && hasPermission(user, 'program') && <AdminProgram user={user} />}
          {active === 'foto_homepage' && hasPermission(user, 'foto_homepage') && <AdminHomepagePhotos />}
          {active === 'program_unggulan' && hasPermission(user, 'program_unggulan') && <AdminFeaturedPrograms />}
          {active === 'testimoni' && hasPermission(user, 'testimoni') && <AdminTestimonials />}
          {active === 'galeri' && hasPermission(user, 'galeri') && <AdminGaleri />}
          {active === 'pengaturan' && hasPermission(user, 'pengaturan') && (
            <AdminPengaturan currentUser={user} onCurrentUserUpdated={(u) => setUser(u)} />
          )}
        </motion.div>
      </main>
    </div>
  )
}
