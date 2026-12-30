// src/app/components/GaleriPage.tsx
// Data galeri diambil dinamis dari API (/api/galleries -> database + Supabase Storage)
// sehingga setiap CRUD di Admin Panel langsung tercermin di halaman publik.

import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, X, ChevronLeft, ChevronRight, RefreshCw, Image as ImageIcon } from 'lucide-react'
import { AmbientGlow, ScrollReveal } from './ScrollReveal'
import { galleryApi, type GalleryItem } from '../lib/api'
import { useSettings } from '../hooks/useSettings'
import { buildPagePath, navigateToPath, parseRoute } from '../lib/router'

interface CategoryGroup {
  id: string
  name: string
  description: string
  cover: string
  color: string
  images: { id: number; src: string; caption: string; title: string }[]
}

const CATEGORY_META: Record<string, { name: string; description: string; color: string; order: number }> = {
  batik: {
    name: 'Batik',
    description: 'Seni membatik tradisional — dari lilin malam hingga karya kain yang memukau.',
    color: '#C0392B',
    order: 1,
  },
  melukis: {
    name: 'Melukis',
    description: 'Ekspresi jiwa lewat kuas dan cat — setiap goresan adalah cerita.',
    color: '#2471A3',
    order: 2,
  },
  personality: {
    name: 'Personality',
    description: 'Momen kebersamaan, potret diri, dan karakter unik setiap anggota AORA.',
    color: '#1E8449',
    order: 3,
  },
  sablon: {
    name: 'Sablon',
    description: 'Dari desain digital ke media cetak — seni sablon yang penuh kreativitas.',
    color: '#6C3483',
    order: 4,
  },
  tari: {
    name: 'Tari',
    description: 'Gerak yang bercerita — pentas tari tradisional dan kontemporer.',
    color: '#D4AC0D',
    order: 5,
  },
  'seni-budaya': {
    name: 'Seni & Budaya',
    description: 'Dokumentasi kegiatan seni dan pelestarian budaya di AORA.',
    color: '#E63946',
    order: 6,
  },
  kuliner: {
    name: 'Kuliner',
    description: 'Praktik barista, tata boga, dan keterampilan kuliner modern.',
    color: '#CA6F1E',
    order: 7,
  },
  teknologi: {
    name: 'Teknologi',
    description: 'Kegiatan belajar komputer, perangkat, dan keterampilan digital.',
    color: '#1F618D',
    order: 8,
  },
  fashion: {
    name: 'Fashion',
    description: 'Dokumentasi tata rias, desain busana, dan kreativitas mode.',
    color: '#884EA0',
    order: 9,
  },
  kegiatan: {
    name: 'Kegiatan',
    description: 'Beragam momen acara, kunjungan, dan aktivitas komunitas AORA.',
    color: '#0A1F44',
    order: 10,
  },
}

const FALLBACK_COLORS = ['#0A1F44', '#E63946', '#1F618D', '#1E8449', '#6C3483', '#CA6F1E']

const toCategoryKey = (raw: string | null | undefined): string => {
  const cleaned = (raw || 'Kegiatan')
    .trim()
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return cleaned || 'kegiatan'
}

const buildGroups = (items: GalleryItem[]): CategoryGroup[] => {
  const map = new Map<string, CategoryGroup>()

  items.forEach((item) => {
    const rawCat = item.category?.trim() || 'Kegiatan'
    const key = toCategoryKey(rawCat)
    const meta = CATEGORY_META[key]
    const existing = map.get(key)

    const photo = {
      id: item.id,
      src: item.image_url,
      title: item.title,
      caption: item.caption?.trim() || item.title,
    }

    if (existing) {
      existing.images.push(photo)
      return
    }

    const fallbackColor = FALLBACK_COLORS[map.size % FALLBACK_COLORS.length]
    map.set(key, {
      id: key,
      name: meta?.name || rawCat,
      description: meta?.description || `Dokumentasi kegiatan kategori ${rawCat} dari komunitas AORA.`,
      cover: item.image_url,
      color: meta?.color || fallbackColor,
      images: [photo],
    })
  })

  return Array.from(map.values()).sort((a, b) => {
    const oa = CATEGORY_META[a.id]?.order ?? 99
    const ob = CATEGORY_META[b.id]?.order ?? 99
    if (oa !== ob) return oa - ob
    return a.name.localeCompare(b.name, 'id')
  })
}

// ─── Lightbox ───────────────────────────────────────────────────────────────
function Lightbox({
  images,
  index,
  onClose,
  onPrev,
  onNext,
}: {
  images: { id: number; src: string; caption: string; title: string }[]
  index: number
  onClose: () => void
  onPrev: () => void
  onNext: () => void
}) {
  const img = images[index]

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft' && index > 0) onPrev()
      if (e.key === 'ArrowRight' && index < images.length - 1) onNext()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [index, images.length, onClose, onPrev, onNext])

  return (
    <div
      className="galeri-lightbox-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau foto ${index + 1} dari ${images.length}: ${img.caption}`}
    >
      <div className="galeri-lightbox-box" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="galeri-lightbox-close"
          onClick={onClose}
          aria-label="Tutup pratinjau foto"
        >
          <X size={22} />
        </button>

        <div className="galeri-lightbox-img-wrap">
          <img src={img.src} alt={img.caption} className="galeri-lightbox-img" />
        </div>

        <div className="galeri-lightbox-nav">
          <button
            type="button"
            className="galeri-lightbox-arrow"
            onClick={onPrev}
            disabled={index === 0}
            aria-label="Foto sebelumnya"
          >
            <ChevronLeft size={28} />
          </button>
          <div className="galeri-lightbox-caption">
            <p>{img.caption}</p>
            <span>{index + 1} / {images.length}</span>
          </div>
          <button
            type="button"
            className="galeri-lightbox-arrow"
            onClick={onNext}
            disabled={index === images.length - 1}
            aria-label="Foto berikutnya"
          >
            <ChevronRight size={28} />
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Detail View (setelah klik kategori) ────────────────────────────────────
function CategoryDetail({
  category,
  onBack,
}: {
  category: CategoryGroup
  onBack: () => void
}) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null)

  return (
    <div>
      <section
        className="galeri-detail-hero"
        style={{ '--accent': category.color } as React.CSSProperties}
      >
        <div className="galeri-detail-hero-bg">
          <img src={category.cover} alt={category.name} className="galeri-detail-hero-cover" />
          <div className="galeri-detail-hero-overlay" />
        </div>
        <div className="galeri-detail-hero-content">
          <ScrollReveal direction="left">
            <button type="button" className="galeri-back-btn" onClick={onBack}>
              <ArrowLeft size={18} />
              <span>Kembali ke Galeri</span>
            </button>
          </ScrollReveal>
          <ScrollReveal delay={0.08}>
            <span className="galeri-detail-badge" style={{ background: category.color }}>
              {category.name}
            </span>
            <h1 className="galeri-detail-title">{category.name}</h1>
          </ScrollReveal>
          <ScrollReveal delay={0.16}>
            <p className="galeri-detail-desc">{category.description}</p>
            <p className="galeri-detail-count">{category.images.length} Foto</p>
          </ScrollReveal>
        </div>
      </section>

      <section className="galeri-detail-grid-section">
        <div className="galeri-detail-grid">
          {category.images.map((img, i) => (
            <ScrollReveal key={img.id} direction="tilt" tilt={i % 2 === 0 ? -2 : 2} delay={(i % 3) * 0.08}>
              <button
                type="button"
                className="galeri-detail-card"
                onClick={() => setLightboxIdx(i)}
                aria-label={`Buka foto ${i + 1}: ${img.caption}`}
              >
                <img src={img.src} alt={img.caption} className="galeri-detail-card-img" />
                <div className="galeri-detail-card-overlay">
                  <p className="galeri-detail-card-caption">{img.caption}</p>
                  <span className="galeri-detail-card-num">#{i + 1}</span>
                </div>
              </button>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {lightboxIdx !== null && (
        <Lightbox
          images={category.images}
          index={lightboxIdx}
          onClose={() => setLightboxIdx(null)}
          onPrev={() => setLightboxIdx((p) => Math.max(0, (p ?? 0) - 1))}
          onNext={() =>
            setLightboxIdx((p) => Math.min(category.images.length - 1, (p ?? 0) + 1))
          }
        />
      )}
    </div>
  )
}

// ─── Main GaleriPage ────────────────────────────────────────────────────────
export function GaleriPage() {
  const { settings } = useSettings()
  const [items, setItems] = useState<GalleryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(() => parseRoute().galleryCategory)

  const selectCategory = (id: string | null) => {
    setSelectedId(id)
    navigateToPath(buildPagePath('galeri', { galleryCategory: id }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  useEffect(() => {
    const onPopState = () => {
      setSelectedId(parseRoute().galleryCategory)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await galleryApi.getAll()
      setItems(data)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Gagal memuat galeri.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const categories = useMemo(() => buildGroups(items), [items])
  const selected = useMemo(
    () => categories.find((cat) => cat.id === selectedId) ?? null,
    [categories, selectedId]
  )

  if (selected) {
    return (
      <CategoryDetail
        category={selected}
        onBack={() => selectCategory(null)}
      />
    )
  }

  if (loading && selectedId) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-[#0A1F44]/50 px-6">
        <RefreshCw className="w-7 h-7 animate-spin mb-3" />
        <p className="text-sm font-semibold">Memuat detail galeri...</p>
      </div>
    )
  }

  return (
    <div>
      <section className="galeri-hero">
        <AmbientGlow className="galeri-hero-blob galeri-hero-blob-1" duration={24} driftX={-30} driftY={18} />
        <AmbientGlow className="galeri-hero-blob galeri-hero-blob-2" duration={20} delay={1} driftX={26} driftY={-16} />
        <div className="galeri-hero-inner">
          <ScrollReveal>
            <span className="galeri-hero-badge">{settings.galeri_hero_badge || 'Dokumentasi'}</span>
          </ScrollReveal>
          <ScrollReveal delay={0.08}>
            <h1 className="galeri-hero-title">
              {settings.galeri_hero_title || 'Galeri Kegiatan'}
            </h1>
          </ScrollReveal>
          <ScrollReveal delay={0.16}>
            <p className="galeri-hero-subtitle">
              {settings.galeri_hero_desc || 'Pilih kategori di bawah untuk menjelajahi momen-momen luar biasa dari komunitas Aora.'}
            </p>
          </ScrollReveal>
        </div>
      </section>

      <section className="galeri-cat-section">
        <ScrollReveal className="galeri-cat-header">
          <h2 className="galeri-cat-heading">{settings.galeri_cat_heading || 'Pilih Kategori'}</h2>
          <p className="galeri-cat-sub">
            {loading ? 'Memuat galeri...' : `${categories.length} kategori tersedia`}
          </p>
        </ScrollReveal>

        {loading ? (
          <div className="py-16 text-center text-[#0A1F44]/50">
            <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-3" />
            <p className="text-sm font-semibold">Memuat dokumentasi galeri...</p>
          </div>
        ) : error ? (
          <div className="max-w-lg mx-auto bg-red-50 border border-red-200 text-red-700 rounded-2xl p-6 text-center">
            <p className="text-sm font-bold mb-3">{error}</p>
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-2 bg-[#E63946] text-white px-5 py-2.5 rounded-xl text-sm font-bold"
            >
              <RefreshCw className="w-4 h-4" /> Coba Lagi
            </button>
          </div>
        ) : categories.length === 0 ? (
          <div className="py-16 text-center text-[#0A1F44]/40">
            <ImageIcon className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">Belum ada foto galeri yang dipublikasikan.</p>
          </div>
        ) : (
          <div className="galeri-cat-grid">
            {categories.map((cat, index) => (
              <ScrollReveal key={cat.id} direction="tilt" tilt={index % 2 === 0 ? -2 : 2} delay={(index % 3) * 0.08}>
                <button
                  type="button"
                  className="galeri-cat-card"
                  onClick={() => selectCategory(cat.id)}
                  aria-label={`Lihat kategori ${cat.name}`}
                >
                  <img src={cat.cover} alt={cat.name} className="galeri-cat-card-img" />

                  <div
                    className="galeri-cat-card-overlay"
                    style={{ '--cat-color': cat.color } as React.CSSProperties}
                  />

                  <span className="galeri-cat-count" style={{ background: cat.color }}>
                    {cat.images.length} Foto
                  </span>

                  <div className="galeri-cat-card-body">
                    <h3 className="galeri-cat-card-name">{cat.name}</h3>
                    <p className="galeri-cat-card-desc">{cat.description}</p>
                    <span className="galeri-cat-card-cta" style={{ color: cat.color }}>
                      Lihat Foto →
                    </span>
                  </div>

                  <div className="galeri-cat-card-shine" />
                </button>
              </ScrollReveal>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
