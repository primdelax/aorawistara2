// src/app/context/SettingsContext.tsx
// Global provider — fetch settings ONCE, share across all pages

import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { settingsApi, type SiteSettings } from '../lib/api'

export const DEFAULT_SETTINGS: SiteSettings = {
  site_name: 'Aora',
  tagline: 'Lembaga Kursus',
  address: 'Jl Tambak Medokan Ayu 6-C/56B',
  phone: '0822 2591 6619 (pak hari)',
  email: 'info@aora.id',
  instagram: 'https://instagram.com/aora',
  facebook: 'https://facebook.com/aora',
  youtube: 'https://youtube.com/@aora',
  tiktok: 'https://tiktok.com/@aora',
  maps_url: 'https://share.google/SVdjuvR7RWXbMcyMe',
  operational_hours: 'Senin-Jumat 10.00-17.00',
  logo_url: null,
  about_text:
    'Aora adalah Lembaga Kursus yang membentuk individu berdaya saing melalui kombinasi lifeskill praktis dan ekspresi seni.',

  // Beranda
  home_hero_eyebrow: 'Lembaga Kursus',
  home_about_badge: 'Tentang Kami',
  home_about_title: 'Kami Beda Tapi Luar Biasa.',
  home_about_subtext:
    'Dengan pengajar berpengalaman dan kurikulum berbasis komunitas, AORA hadir sebagai rumah bagi mereka yang siap berbeda — dan menjadi luar biasa.',
  home_featured_badge: 'Program Unggulan',
  home_featured_title: 'Program Kami',
  home_testi_badge: 'Alumni Aora',
  home_testi_title: 'Apa Kata Mereka',
  home_cta_title: 'Siap menjadi luar biasa?',
  home_cta_desc:
    'Bergabunglah dengan komunitas Aora hari ini. Konsultasi gratis via WhatsApp.',

  // Profil
  profil_hero_title: 'Tentang Aora',
  profil_hero_desc:
    'Lembaga Kursus yang membentuk pribadi unggul melalui lifeskill dan seni.',
  profil_about_badge: 'Tentang Kami',
  profil_about_title: 'Kami Beda Tapi Luar Biasa.',
  profil_visimisi_badge: 'Arah Kami',
  profil_visimisi_title: 'Visi & Misi',
  profil_visi_text:
    'Menjadi lembaga pelatihan terdepan yang melahirkan pribadi luar biasa — kreatif, kompeten, dan percaya diri.',
  profil_why_badge: 'Keunggulan',
  profil_why_title: 'Mengapa Memilih AORA?',

  // Program
  program_hero_badge: 'Program & Pelatihan',
  program_hero_title: 'Program Kami',
  program_hero_desc:
    'Pilihan pelatihan untuk membentuk lifeskill dan jati diri. Pilih program yang sesuai dengan passionmu dan jadilah luar biasa.',
  program_types_badge: 'Jenis Program',
  program_types_title: 'Temukan Program yang Tepat',
  program_types_desc:
    'Tiga jenis program pelatihan yang dirancang untuk berbagai kebutuhan dan gaya belajar.',
  program_type_intensif_title: 'Program Intensif',
  program_type_intensif_desc:
    'Program pembelajaran intensif dengan jadwal padat dan materi mendalam. Cocok untuk peserta yang ingin menguasai keahlian dalam waktu singkat.',
  program_type_intensif_image: '/program-intensif.png',
  program_type_short_course_title: 'Short Course',
  program_type_short_course_desc:
    'Kelas singkat yang fokus pada praktik kreatif dan hasil karya nyata. Cocok untuk peserta yang ingin belajar cepat lewat pengalaman langsung.',
  program_type_short_course_image: '/program-bimbel.png',
  program_type_reguler_title: 'Program Reguler',
  program_type_reguler_desc:
    'Program pembelajaran rutin dengan jadwal fleksibel dan biaya terjangkau. Ideal bagi peserta yang ingin belajar konsisten tanpa tekanan waktu.',
  program_type_reguler_image: '/program-reguler.png',

  // Galeri
  galeri_hero_badge: 'Dokumentasi',
  galeri_hero_title: 'Galeri Kegiatan',
  galeri_hero_desc:
    'Pilih kategori di bawah untuk menjelajahi momen-momen luar biasa dari komunitas Aora.',
  galeri_cat_heading: 'Pilih Kategori',

  // Kontak
  kontak_hero_badge: 'Hubungi Kami',
  kontak_hero_title: 'Mari Terhubung',
  kontak_hero_desc:
    'Tim Aora siap menjawab pertanyaanmu. Konsultasi gratis dan respon cepat via WhatsApp.',
  kontak_cta_title: 'Siap memulai perjalanan luar biasa?',
  kontak_cta_desc:
    'Tim kami akan membantumu memilih program yang paling sesuai. Gratis dan tanpa komitmen.',
}

export function buildWhatsAppUrl(phone: string): string {
  let digits = phone.replace(/\D/g, '')
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`
  return `https://wa.me/${digits}`
}

interface SettingsContextValue {
  settings: SiteSettings
  loading: boolean
  error: string | null
  refresh: () => void
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT_SETTINGS,
  loading: false,
  error: null,
  refresh: () => {},
})

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSettings = async (signal?: AbortSignal) => {
    setLoading(true)
    setError(null)
    try {
      const data = await settingsApi.get()
      if (!signal?.aborted) setSettings({ ...DEFAULT_SETTINGS, ...data })
    } catch (e) {
      if (!signal?.aborted) {
        setError(e instanceof Error ? e.message : 'Gagal memuat pengaturan')
      }
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchSettings(controller.signal)
    return () => controller.abort()
  }, [])

  return (
    <SettingsContext.Provider
      value={{ settings, loading, error, refresh: () => fetchSettings() }}
    >
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettings(): SettingsContextValue {
  return useContext(SettingsContext)
}
