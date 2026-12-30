// src/app/components/admin/AdminPengaturan.tsx
import { useState, useEffect } from 'react'
import {
  settingsApi,
  isFullAccess,
  type AdminUser,
  type SiteSettings,
} from '../../lib/api'
import { DEFAULT_SETTINGS, useSettings } from '../../context/SettingsContext'
import { AdminAccountsSection } from './AdminAccountsSection'
import {
  Check,
  RefreshCw,
  Globe,
  Phone,
  Mail,
  Instagram,
  Youtube,
  MapPin,
  Save,
  X,
  Clock,
  Type,
  Users,
} from 'lucide-react'

type SettingsTab = 'umum' | 'teks' | 'akun'

const VALID_TABS = new Set<SettingsTab>(['umum', 'teks', 'akun'])

const readSettingsTabFromUrl = (): SettingsTab => {
  const raw = new URLSearchParams(window.location.search).get('tab') as SettingsTab | null
  return raw && VALID_TABS.has(raw) ? raw : 'umum'
}

export function AdminPengaturan({
  currentUser,
  onCurrentUserUpdated,
}: {
  currentUser?: AdminUser | null
  onCurrentUserUpdated?: (u: AdminUser) => void
}) {
  const { refresh: refreshGlobalSettings } = useSettings()
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState<SettingsTab>(() => readSettingsTabFromUrl())
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null)
  const [loadError, setLoadError] = useState('')
  const canManageAccounts = isFullAccess(currentUser)

  const selectTab = (next: SettingsTab) => {
    setTab(next)
    const params = new URLSearchParams(window.location.search)
    params.set('tab', next)
    window.history.replaceState(null, '', `/admin/pengaturan?${params.toString()}`)
  }

  useEffect(() => {
    if (currentUser && !canManageAccounts && tab === 'akun') {
      selectTab('umum')
    }
  }, [currentUser, canManageAccounts, tab])

  const showToast = (type: 'ok' | 'err', msg: string) => {
    setToast({ type, msg })
    setTimeout(() => setToast(null), 3500)
  }

  const loadSettings = () => {
    setLoading(true)
    setLoadError('')
    settingsApi
      .get()
      .then((data) => setSettings({ ...DEFAULT_SETTINGS, ...data }))
      .catch((e: unknown) => setLoadError(e instanceof Error ? e.message : 'Gagal memuat pengaturan dari server.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadSettings()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await settingsApi.update(settings)
      if (res?.data) {
        setSettings({ ...DEFAULT_SETTINGS, ...res.data })
      }
      refreshGlobalSettings()
      showToast('ok', 'Pengaturan berhasil disimpan dan langsung tampil di website!')
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Gagal menyimpan pengaturan.')
    } finally {
      setSaving(false)
    }
  }

  const set = (key: keyof SiteSettings, val: string) =>
    setSettings((s) => ({ ...s, [key]: val }))

  if (loading) {
    return (
      <div className="py-20 text-center text-[#0A1F44]/50">
        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
        <p className="text-sm">Memuat pengaturan...</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl">
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-6 right-6 z-[100] px-5 py-4 rounded-2xl shadow-xl flex items-center gap-3 text-sm ${
            toast.type === 'ok' ? 'bg-green-600 text-white' : 'bg-[#E63946] text-white'
          }`}
          style={{ fontWeight: 700 }}
        >
          {toast.type === 'ok' ? <Check className="w-5 h-5" /> : <X className="w-5 h-5" />}
          {toast.msg}
        </div>
      )}

      {loadError && (
        <div className="mb-5 bg-red-50/80 border border-red-200 text-red-700 rounded-2xl px-5 py-4 text-sm flex items-center justify-between gap-3 flex-wrap">
          <span className="font-semibold">{loadError}</span>
          <button type="button" onClick={loadSettings} className="inline-flex items-center gap-1.5 bg-[#0A1F44] text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-[#13326B] transition-colors">
            <RefreshCw className="w-3.5 h-3.5" /> Coba Lagi
          </button>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 mb-6">
        <TabBtn active={tab === 'umum'} onClick={() => selectTab('umum')} icon={<Globe className="w-4 h-4" />} label="Identitas & Kontak" />
        <TabBtn active={tab === 'teks'} onClick={() => selectTab('teks')} icon={<Type className="w-4 h-4" />} label="Judul & Deskripsi Web" />
        {canManageAccounts && (
          <TabBtn active={tab === 'akun'} onClick={() => selectTab('akun')} icon={<Users className="w-4 h-4" />} label="Manajemen Akun" />
        )}
      </div>

      {tab === 'umum' && (
        <div className="space-y-5">
          <Section title="Identitas Website" icon={<Globe className="w-4 h-4" />}>
            <Field label="Nama Website" value={settings.site_name} onChange={(v) => set('site_name', v)} placeholder="Aora" />
            <Field label="Tagline / Slogan" value={settings.tagline} onChange={(v) => set('tagline', v)} placeholder="Lembaga Kursus" />
            <Area label="Tentang Kami (ringkasan utama)" value={settings.about_text} onChange={(v) => set('about_text', v)} rows={4} />
          </Section>

          <Section title="Informasi Kontak" icon={<Phone className="w-4 h-4" />}>
            <Field label="Nomor Telepon / WhatsApp" value={settings.phone} onChange={(v) => set('phone', v)} placeholder="0822 2591 6619" />
            <Field label="Email" value={settings.email} onChange={(v) => set('email', v)} placeholder="info@aora.id" icon={<Mail className="w-4 h-4" />} />
            <Field label="Jam Operasional" value={settings.operational_hours} onChange={(v) => set('operational_hours', v)} placeholder="Senin-Jumat 10.00-17.00" icon={<Clock className="w-4 h-4" />} />
            <Area label="Alamat Lengkap" value={settings.address} onChange={(v) => set('address', v)} rows={3} />
          </Section>

          <Section title="Media Sosial" icon={<Instagram className="w-4 h-4" />}>
            <Field label="Instagram" value={settings.instagram} onChange={(v) => set('instagram', v)} />
            <Field label="Facebook" value={settings.facebook} onChange={(v) => set('facebook', v)} />
            <Field label="YouTube" value={settings.youtube} onChange={(v) => set('youtube', v)} icon={<Youtube className="w-4 h-4" />} />
            <Field label="TikTok" value={settings.tiktok} onChange={(v) => set('tiktok', v)} />
          </Section>

          <Section title="Lokasi Google Maps" icon={<MapPin className="w-4 h-4" />}>
            <Field label="Link Google Maps" value={settings.maps_url} onChange={(v) => set('maps_url', v)} />
            <p className="text-[#0A1F44]/50 text-xs -mt-1">Link ini dipakai untuk tombol Buka Google Maps di halaman Kontak.</p>
          </Section>
        </div>
      )}

      {tab === 'teks' && (
        <div className="space-y-5">
          <Section title="Halaman Beranda" icon={<Type className="w-4 h-4" />}>
            <Field label="Label Atas Hero" value={settings.home_hero_eyebrow} onChange={(v) => set('home_hero_eyebrow', v)} />
            <Field label="Badge Tentang Kami" value={settings.home_about_badge} onChange={(v) => set('home_about_badge', v)} />
            <Field label="Judul Tentang Kami" value={settings.home_about_title} onChange={(v) => set('home_about_title', v)} />
            <Area label="Paragraf Kedua Tentang Kami" value={settings.home_about_subtext} onChange={(v) => set('home_about_subtext', v)} rows={3} />
            <Field label="Badge Program Unggulan" value={settings.home_featured_badge} onChange={(v) => set('home_featured_badge', v)} />
            <Field label="Judul Program Unggulan" value={settings.home_featured_title} onChange={(v) => set('home_featured_title', v)} />
            <Field label="Badge Testimoni" value={settings.home_testi_badge} onChange={(v) => set('home_testi_badge', v)} />
            <Field label="Judul Testimoni" value={settings.home_testi_title} onChange={(v) => set('home_testi_title', v)} />
            <Field label="Judul CTA Bawah" value={settings.home_cta_title} onChange={(v) => set('home_cta_title', v)} />
            <Area label="Deskripsi CTA Bawah" value={settings.home_cta_desc} onChange={(v) => set('home_cta_desc', v)} rows={2} />
          </Section>

          <Section title="Halaman Profil" icon={<Type className="w-4 h-4" />}>
            <Field label="Judul Hero Profil" value={settings.profil_hero_title} onChange={(v) => set('profil_hero_title', v)} />
            <Area label="Deskripsi Hero Profil" value={settings.profil_hero_desc} onChange={(v) => set('profil_hero_desc', v)} rows={2} />
            <Field label="Badge Tentang Kami" value={settings.profil_about_badge} onChange={(v) => set('profil_about_badge', v)} />
            <Field label="Judul Tentang Kami" value={settings.profil_about_title} onChange={(v) => set('profil_about_title', v)} />
            <Field label="Badge Visi & Misi" value={settings.profil_visimisi_badge} onChange={(v) => set('profil_visimisi_badge', v)} />
            <Field label="Judul Visi & Misi" value={settings.profil_visimisi_title} onChange={(v) => set('profil_visimisi_title', v)} />
            <Area label="Teks Visi" value={settings.profil_visi_text} onChange={(v) => set('profil_visi_text', v)} rows={3} />
            <Field label="Badge Keunggulan" value={settings.profil_why_badge} onChange={(v) => set('profil_why_badge', v)} />
            <Field label="Judul Keunggulan" value={settings.profil_why_title} onChange={(v) => set('profil_why_title', v)} />
          </Section>

          <Section title="Halaman Program & 3 Kartu Jenis Program" icon={<Type className="w-4 h-4" />}>
            <Field label="Badge Hero Program" value={settings.program_hero_badge} onChange={(v) => set('program_hero_badge', v)} />
            <Field label="Judul Hero Program" value={settings.program_hero_title} onChange={(v) => set('program_hero_title', v)} />
            <Area label="Deskripsi Hero Program" value={settings.program_hero_desc} onChange={(v) => set('program_hero_desc', v)} rows={2} />
            <Field label="Badge Section Jenis Program" value={settings.program_types_badge} onChange={(v) => set('program_types_badge', v)} />
            <Field label="Judul Section Jenis Program" value={settings.program_types_title} onChange={(v) => set('program_types_title', v)} />
            <Area label="Deskripsi Section Jenis Program" value={settings.program_types_desc} onChange={(v) => set('program_types_desc', v)} rows={2} />

            <div className="pt-3 border-t border-[#0A1F44]/10 space-y-4">
              <p className="text-[#E63946] text-xs uppercase tracking-widest" style={{ fontWeight: 900 }}>
                Kartu Jenis Program (tampil di Publik &amp; Admin)
              </p>
              <Field label="Judul Kartu 1 — Intensif" value={settings.program_type_intensif_title} onChange={(v) => set('program_type_intensif_title', v)} />
              <Area label="Deskripsi Kartu 1 — Intensif" value={settings.program_type_intensif_desc} onChange={(v) => set('program_type_intensif_desc', v)} rows={2} />

              <Field label="Judul Kartu 2 — Short Course" value={settings.program_type_short_course_title} onChange={(v) => set('program_type_short_course_title', v)} />
              <Area label="Deskripsi Kartu 2 — Short Course" value={settings.program_type_short_course_desc} onChange={(v) => set('program_type_short_course_desc', v)} rows={2} />

              <Field label="Judul Kartu 3 — Reguler" value={settings.program_type_reguler_title} onChange={(v) => set('program_type_reguler_title', v)} />
              <Area label="Deskripsi Kartu 3 — Reguler" value={settings.program_type_reguler_desc} onChange={(v) => set('program_type_reguler_desc', v)} rows={2} />
            </div>
          </Section>

          <Section title="Halaman Galeri" icon={<Type className="w-4 h-4" />}>
            <Field label="Badge Hero Galeri" value={settings.galeri_hero_badge} onChange={(v) => set('galeri_hero_badge', v)} />
            <Field label="Judul Hero Galeri" value={settings.galeri_hero_title} onChange={(v) => set('galeri_hero_title', v)} />
            <Area label="Deskripsi Hero Galeri" value={settings.galeri_hero_desc} onChange={(v) => set('galeri_hero_desc', v)} rows={2} />
            <Field label="Judul Grid Kategori" value={settings.galeri_cat_heading} onChange={(v) => set('galeri_cat_heading', v)} />
          </Section>

          <Section title="Halaman Kontak" icon={<Type className="w-4 h-4" />}>
            <Field label="Badge Hero Kontak" value={settings.kontak_hero_badge} onChange={(v) => set('kontak_hero_badge', v)} />
            <Field label="Judul Hero Kontak" value={settings.kontak_hero_title} onChange={(v) => set('kontak_hero_title', v)} />
            <Area label="Deskripsi Hero Kontak" value={settings.kontak_hero_desc} onChange={(v) => set('kontak_hero_desc', v)} rows={2} />
            <Field label="Judul CTA Bawah Kontak" value={settings.kontak_cta_title} onChange={(v) => set('kontak_cta_title', v)} />
            <Area label="Deskripsi CTA Bawah Kontak" value={settings.kontak_cta_desc} onChange={(v) => set('kontak_cta_desc', v)} rows={2} />
          </Section>
        </div>
      )}

      {tab === 'akun' && canManageAccounts && (
        <AdminAccountsSection
          currentUser={currentUser ?? null}
          onCurrentUserUpdated={onCurrentUserUpdated}
          onToast={showToast}
        />
      )}

      {tab !== 'akun' && (
        <div className="mt-6 mb-10 flex items-center justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 bg-[#E63946] hover:bg-[#c42d3a] disabled:opacity-60 text-white px-8 py-4 rounded-xl shadow-lg shadow-[#E63946]/20 transition-colors"
            style={{ fontWeight: 800 }}
          >
            <Save className="w-5 h-5" />
            {saving ? 'Menyimpan...' : 'Simpan Semua Pengaturan'}
          </button>
        </div>
      )}
    </div>
  )
}

function TabBtn({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm border transition-colors ${
        active
          ? 'bg-[#0A1F44] text-white border-[#0A1F44] shadow-md'
          : 'bg-white text-[#0A1F44] border-[#0A1F44]/10 hover:bg-[#0A1F44] hover:text-white hover:border-[#0A1F44]'
      }`}
      style={{ fontWeight: 800 }}
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}

function Section({
  title,
  icon,
  children,
}: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="bg-white rounded-2xl border border-[#0A1F44]/10 overflow-hidden">
      <div className="px-6 py-4 border-b border-[#0A1F44]/10 flex items-center gap-3 bg-[#0A1F44]/[0.02]">
        <div className="w-8 h-8 bg-[#0A1F44] rounded-lg flex items-center justify-center text-white shrink-0">
          {icon}
        </div>
        <h3 className="text-[#0A1F44]" style={{ fontWeight: 800, fontSize: 15 }}>
          {title}
        </h3>
      </div>
      <div className="p-6 space-y-4">{children}</div>
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  icon,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  icon?: React.ReactNode
}) {
  return (
    <div>
      <label className="text-[#0A1F44]/65 text-xs uppercase tracking-widest block mb-1.5" style={{ fontWeight: 800 }}>
        {label}
      </label>
      <div className="relative">
        {icon && <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#0A1F44]/40">{icon}</span>}
        <input
          type="text"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full bg-[#F4F6FA] px-4 py-3 rounded-xl outline-none border border-transparent focus:border-[#E63946] focus:bg-white text-sm text-[#0A1F44] transition-colors ${
            icon ? 'pl-10' : ''
          }`}
        />
      </div>
    </div>
  )
}

function Area({
  label,
  value,
  onChange,
  rows = 3,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  rows?: number
}) {
  return (
    <div>
      <label className="text-[#0A1F44]/65 text-xs uppercase tracking-widest block mb-1.5" style={{ fontWeight: 800 }}>
        {label}
      </label>
      <textarea
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        className="w-full bg-[#F4F6FA] px-4 py-3 rounded-xl outline-none border border-transparent focus:border-[#E63946] focus:bg-white resize-y text-sm text-[#0A1F44] transition-colors"
      />
    </div>
  )
}
