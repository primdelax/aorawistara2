// src/app/components/admin/AdminDashboard.tsx
import { useState, useEffect } from 'react'
import {
  dashboardApi,
  hasPermission,
  isFullAccess,
  formatAccessLabel,
  type AdminUser,
  type DashboardStats,
  type PermissionKey,
} from '../../lib/api'
import {
  BookOpen,
  Image as ImageIcon,
  TrendingUp,
  RefreshCw,
  BookMarked,
  Settings,
  MessageSquareQuote,
  Users,
  ShieldCheck,
  Images,
  Star,
} from 'lucide-react'

const GUIDE_ITEMS: { key: string; perm: PermissionKey; icon: React.ReactNode; title: string; desc: string }[] = [
  { key: 'program',          perm: 'program',          icon: <BookMarked className="w-4 h-4" />,          title: 'Program',          desc: 'Tambah, ubah, dan hapus program serta jadwal' },
  { key: 'foto_homepage',    perm: 'foto_homepage',    icon: <Images className="w-4 h-4" />,              title: 'Foto Homepage',    desc: 'Kelola foto animasi slideshow Beranda' },
  { key: 'program_unggulan', perm: 'program_unggulan', icon: <Star className="w-4 h-4" />,                title: 'Program Unggulan', desc: 'Kelola kartu program unggulan Beranda' },
  { key: 'testimoni',        perm: 'testimoni',        icon: <MessageSquareQuote className="w-4 h-4" />,  title: 'Testimoni',        desc: 'Kelola foto dan komentar alumni Beranda' },
  { key: 'galeri',           perm: 'galeri',           icon: <ImageIcon className="w-4 h-4" />,           title: 'Galeri',           desc: 'Upload, ubah, dan hapus foto galeri publik' },
  { key: 'pengaturan',       perm: 'pengaturan',       icon: <Settings className="w-4 h-4" />,            title: 'Pengaturan',       desc: 'Ubah judul, deskripsi, kontak, & kelola akun' },
]

export function AdminDashboard({
  user,
  onNavigate,
}: {
  user: AdminUser | null
  onNavigate?: (key: string) => void
}) {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const fullAccess = isFullAccess(user)

  useEffect(() => {
    let alive = true
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const data = await dashboardApi.getStats()
        if (alive) setStats(data)
      } catch (e: unknown) {
        if (alive) setError(e instanceof Error ? e.message : 'Gagal memuat ringkasan dashboard.')
      } finally {
        if (alive) setLoading(false)
      }
    }
    load()
    return () => { alive = false }
  }, [])

  if (loading) {
    return (
      <div className="py-20 text-center text-[#0A1F44]/50">
        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
        <p className="text-sm font-semibold">Memuat data dashboard...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-6 text-sm font-semibold">
        {error}
      </div>
    )
  }

  const totalPrograms = stats?.programs.total ?? 0
  const activePrograms = stats?.programs.active ?? 0
  const totalGallery = stats?.galleries.total ?? 0
  const accounts = fullAccess ? (stats?.accounts ?? []) : []
  const allowedGuides = GUIDE_ITEMS.filter((item) => hasPermission(user, item.perm))

  return (
    <div>
      {/* 3 Kartu Statistik Atas — awal PUTIH semua, hover HITAM halus */}
      <div className="grid sm:grid-cols-3 gap-5 mb-8">
        <div className="aora-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <p className="aora-card-muted text-xs uppercase tracking-widest" style={{ fontWeight: 800 }}>
              Total Program
            </p>
            <div className="aora-card-icon-red w-11 h-11 rounded-xl flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <p className="aora-card-title tabular-nums" style={{ fontWeight: 900, fontSize: 48, letterSpacing: '-0.04em', lineHeight: 1 }}>
            {totalPrograms}
          </p>
          <p className="aora-card-muted text-xs mt-3">Seluruh program tersimpan</p>
        </div>

        <div className="aora-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <p className="aora-card-muted text-xs uppercase tracking-widest" style={{ fontWeight: 800 }}>
              Program Aktif
            </p>
            <div className="aora-card-icon w-11 h-11 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="aora-card-title tabular-nums" style={{ fontWeight: 900, fontSize: 48, letterSpacing: '-0.04em', lineHeight: 1 }}>
            {activePrograms}
          </p>
          <p className="aora-card-muted text-xs mt-3">Tampil di halaman publik</p>
        </div>

        <div className="aora-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <p className="aora-card-muted text-xs uppercase tracking-widest" style={{ fontWeight: 800 }}>
              Foto Galeri
            </p>
            <div className="aora-card-icon w-11 h-11 rounded-xl flex items-center justify-center">
              <ImageIcon className="w-5 h-5" />
            </div>
          </div>
          <p className="aora-card-title tabular-nums" style={{ fontWeight: 900, fontSize: 48, letterSpacing: '-0.04em', lineHeight: 1 }}>
            {totalGallery}
          </p>
          <p className="aora-card-muted text-xs mt-3">Tersimpan di Supabase Storage</p>
        </div>
      </div>

      {/* Grid Bawah: Panduan Menu (putih->hitam) + Ringkasan Akun (HANYA Full Access) */}
      <div className={`grid gap-5 ${fullAccess ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
        <div className="aora-card rounded-2xl p-6">
          <h3 className="aora-card-title mb-4" style={{ fontWeight: 900, fontSize: 18, letterSpacing: '-0.02em' }}>
            Panduan Menu Admin
          </h3>
          <div className="space-y-3">
            {allowedGuides.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate?.(item.key)}
                className="aora-card-sub w-full flex items-start gap-3.5 p-4 rounded-xl border text-left transition-transform hover:translate-x-1"
              >
                <div className="aora-card-icon w-9 h-9 rounded-xl flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <p className="aora-card-title text-sm" style={{ fontWeight: 800 }}>{item.title}</p>
                  <p className="aora-card-muted text-xs mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {fullAccess && (
          <div className="aora-card rounded-2xl p-6 flex flex-col">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="aora-card-icon-red w-9 h-9 rounded-xl flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="aora-card-title" style={{ fontWeight: 900, fontSize: 18, letterSpacing: '-0.02em' }}>
                    Ringkasan Akun
                  </h3>
                  <p className="aora-card-muted text-xs">{accounts.length} akun aktif</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate?.('pengaturan')}
                className="aora-card-btn-soft px-3.5 py-2 rounded-xl border text-xs"
                style={{ fontWeight: 800 }}
              >
                Kelola Akun
              </button>
            </div>

            <div className="space-y-2.5 flex-1">
              {accounts.map((acc) => {
                const isAll = isFullAccess(acc)
                return (
                  <div
                    key={acc.id}
                    className="aora-card-sub flex items-center justify-between gap-3 px-4 py-3 rounded-xl border"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-8 h-8 rounded-full bg-[#E63946] text-white flex items-center justify-center text-xs shrink-0"
                        style={{ fontWeight: 900 }}
                      >
                        {(acc.username[0] ?? 'A').toUpperCase()}
                      </div>
                      <p className="aora-card-title text-sm truncate" style={{ fontWeight: 800 }}>
                        {acc.username}
                      </p>
                    </div>
                    <span
                      className={`${isAll ? 'aora-card-chip-accent' : 'aora-card-chip'} inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] shrink-0`}
                      style={{ fontWeight: 800 }}
                    >
                      {isAll && <ShieldCheck className="w-3 h-3" />}
                      {formatAccessLabel(acc.permissions)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
