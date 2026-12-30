// src/app/components/HomePage.tsx
// ✅ WA link, site_name, tagline, about_text diambil dari settings API

import { ArrowRight, MessageSquareQuote, Sparkles, Star } from 'lucide-react'
import { motion, useInView } from 'motion/react'
import { ScrollReveal as Reveal } from './ScrollReveal'
import { ImageWithFallback } from './figma/ImageWithFallback'
import { useSettings, buildWhatsAppUrl, DEFAULT_SETTINGS } from '../hooks/useSettings'
import { featuredProgramApi, homepagePhotoApi, programApi, testimonialApi, type FeaturedProgram, type Testimonial } from '../lib/api'
import { useEffect, useRef, useState } from 'react'
import logoAora from '../../images/LOGO AORA POLOS.png'

// ── Gallery images (from /public/gallery) ──────────────────────────────────
const GALLERY_IMAGES = [
  '/gallery/tari1.jpg',
  '/gallery/tari2.png',
  '/gallery/batik1.jpg',
  '/gallery/batik2.jpg',
  '/gallery/melukis1.jpg',
  '/gallery/melukis2.png',
  '/gallery/melukis3.jpg',
  '/gallery/melukis4.jpg',
  '/gallery/melukis5.jpg',
  '/gallery/melukis6.jpg',
  '/gallery/personality1.jpg',
  '/gallery/sablon1.jpg',
]

// ── Slideshow Component ────────────────────────────────────────────────────
function HeroSlideshow({ images }: { images: string[] }) {
  const [current, setCurrent] = useState(0)
  const [animClass, setAnimClass] = useState('')
  const throwDirRef = useRef<'right' | 'left'>('right')
  const changeTimerRef = useRef<number | null>(null)

  const hasSlides = images.length > 0
  const slides = hasSlides ? images : ['']
  const safeCurrent = hasSlides ? current % slides.length : 0
  const nextIndex = hasSlides ? (safeCurrent + 1) % slides.length : 0

  useEffect(() => {
    setCurrent(0)
    setAnimClass('')
  }, [images])

  useEffect(() => {
    if (images.length <= 1) return

    const timer = window.setTimeout(() => {
      // Alternate direction
      const nextDir = throwDirRef.current === 'right' ? 'left' : 'right'
      throwDirRef.current = nextDir
      setAnimClass(nextDir === 'right' ? 'slide-throw-right' : 'slide-throw-left')

      // Switch current image to the next one after the throw animation finishes (500ms)
      changeTimerRef.current = window.setTimeout(() => {
        setCurrent((prev) => (prev + 1) % images.length)
        setAnimClass('')
      }, 500)
    }, 3000)

    return () => {
      window.clearTimeout(timer)
      if (changeTimerRef.current !== null) {
        window.clearTimeout(changeTimerRef.current)
        changeTimerRef.current = null
      }
    }
  }, [images.length, safeCurrent])

  if (!hasSlides) {
    return (
      <div className="absolute inset-4 rounded-3xl overflow-hidden bg-[#0A1F44] flex items-center justify-center text-white/40 text-sm" style={{ fontWeight: 800 }}>
        Foto homepage belum tersedia
      </div>
    )
  }

  return (
    <div className="absolute inset-4 rounded-3xl overflow-hidden bg-[#0A1F44]">
      <style>{`
        @keyframes throwRight {
          0%   { transform: translate(0, 0) rotate(0deg); opacity: 1; }
          100% { transform: translate(120%, -80%) rotate(25deg); opacity: 0; }
        }
        @keyframes throwLeft {
          0%   { transform: translate(0, 0) rotate(0deg); opacity: 1; }
          100% { transform: translate(-120%, -80%) rotate(-25deg); opacity: 0; }
        }
        .slide-throw-right { animation: throwRight 0.5s cubic-bezier(0.25, 1, 0.5, 1) forwards; z-index: 2; }
        .slide-throw-left  { animation: throwLeft  0.5s cubic-bezier(0.25, 1, 0.5, 1) forwards; z-index: 2; }
      `}</style>
      
      {/* Background (Next) Image */}
      <img
        src={slides[nextIndex]}
        alt="Next Slide"
        className="w-full h-full object-cover"
        style={{ position: 'absolute', inset: 0, zIndex: 1 }}
      />

      {/* Foreground (Current) Image (does the throwing) */}
      <img
        key={current}
        src={slides[safeCurrent]}
        alt={`Gallery ${safeCurrent + 1}`}
        className={`w-full h-full object-cover ${animClass}`}
        style={{ position: 'absolute', inset: 0, zIndex: 2 }}
      />

      {/* dot indicators */}
      <div
        style={{
          position: 'absolute',
          bottom: '12px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: '6px',
          zIndex: 10,
        }}
      >
        {slides.map((_, i) => (
          <div
            key={i}
            style={{
              width: i === safeCurrent ? '20px' : '6px',
              height: '6px',
              borderRadius: '3px',
              background: i === safeCurrent ? '#E63946' : 'rgba(255,255,255,0.5)',
              transition: 'all 0.3s ease',
            }}
          />
        ))}
      </div>
    </div>
  )
}

export function HomePage({ onNavigate }: { onNavigate: (p: any) => void }) {
  const { settings } = useSettings()
  const [homepageImages, setHomepageImages] = useState<string[]>(GALLERY_IMAGES)
  const [featuredPrograms, setFeaturedPrograms] = useState<FeaturedProgram[]>([])
  const [testimonials, setTestimonials] = useState<Testimonial[]>([])
  const [activeProgramCount, setActiveProgramCount] = useState(0)

  const waUrl      = buildWhatsAppUrl(settings.phone || DEFAULT_SETTINGS.phone)
  const siteName   = settings.site_name  || 'Aora'
  const heroEyebrow = settings.home_hero_eyebrow || 'Lembaga Kursus'
  const aboutBadge  = settings.home_about_badge || 'Tentang Kami'
  const aboutTitle  = settings.home_about_title || 'Kami Beda Tapi Luar Biasa.'
  const aboutText   = settings.about_text || ''
  const aboutSub    = settings.home_about_subtext || 'Dengan pengajar berpengalaman dan kurikulum berbasis komunitas, AORA hadir sebagai rumah bagi mereka yang siap berbeda — dan menjadi luar biasa.'
  const featuredBadge = settings.home_featured_badge || 'Program Unggulan'
  const featuredTitle = settings.home_featured_title || 'Program Kami'
  const testiBadge  = settings.home_testi_badge || 'Alumni Aora'
  const testiTitle  = settings.home_testi_title || 'Apa Kata Mereka'
  const ctaTitle    = settings.home_cta_title || 'Siap menjadi luar biasa?'
  const ctaDesc     = settings.home_cta_desc || `Bergabunglah dengan komunitas ${siteName} hari ini. Konsultasi gratis via WhatsApp.`

  useEffect(() => {
    let alive = true

    const loadHomeData = async () => {
      try {
        const [photos, featured, testimonialsData, programs] = await Promise.all([
          homepagePhotoApi.getAll({ status: 'aktif' }),
          featuredProgramApi.getAll({ status: 'aktif' }),
          testimonialApi.getAll({ status: 'aktif' }),
          programApi.getAll({ status: 'aktif' }),
        ])

        if (!alive) return
        setHomepageImages(photos.length ? photos.map(photo => photo.image_url) : [])
        setFeaturedPrograms(featured)
        setTestimonials(testimonialsData)
        setActiveProgramCount(programs.length)
      } catch {
        if (!alive) return
        setHomepageImages(GALLERY_IMAGES)
        setFeaturedPrograms([])
        setTestimonials([])
        setActiveProgramCount(0)
      }
    }

    loadHomeData()
    return () => { alive = false }
  }, [])

  return (
    <div>
      {/* HERO */}
      <section className="relative bg-[#0A1F44] text-white overflow-hidden">
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 -right-40 w-[500px] h-[500px] rounded-full bg-[#E63946]/20 blur-3xl"
          animate={{ x: [0, -32, 0], y: [0, 26, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/2 w-[600px] h-[600px] rounded-full bg-[#E63946]/10 blur-3xl"
          animate={{ x: [0, 38, 0], y: [0, -24, 0], scale: [1.04, 0.94, 1.04] }}
          transition={{ duration: 22, delay: 1, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage: 'radial-gradient(white 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-6 py-24 md:py-32 grid md:grid-cols-12 gap-10 items-center">
          <div className="md:col-span-7">
            <h1
              className="text-white"
              style={{ lineHeight: 1, letterSpacing: '-0.03em' }}
            >
              <motion.span
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="block text-white/80"
                style={{ fontWeight: 700, fontSize: 'clamp(16px, 2.2vw, 26px)', letterSpacing: '0.04em', textTransform: 'uppercase' }}
              >
                {heroEyebrow}
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 26, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.72, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="block text-[#E63946]"
                style={{ fontWeight: 900, fontSize: 'clamp(72px, 12vw, 130px)', letterSpacing: '-0.05em', lineHeight: 0.88 }}
              >
                {siteName}
              </motion.span>
            </h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 text-white/70 max-w-xl"
            >
              {aboutText ||
                'Tempat di mana bakat tumbuh, keahlian terasah, dan masa depan dipersiapkan dengan percaya diri. Pelatihan profesional dari barista hingga seni budaya.'}
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="mt-9 flex flex-wrap gap-4"
            >
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-3 bg-[#25D366] hover:bg-[#1ebe5a] text-white px-7 py-4 rounded-full transition-all hover:scale-[1.02] shadow-lg shadow-[#25D366]/30"
                style={{ fontWeight: 800 }}
              >
                <WhatsAppIcon /> Hubungi via WhatsApp
              </a>
              <button
                onClick={() => onNavigate('program')}
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur border border-white/20 text-white px-7 py-4 rounded-full transition-all"
                style={{ fontWeight: 700 }}
              >
                Lihat Program <ArrowRight className="w-5 h-5" />
              </button>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="md:col-span-5 relative"
          >
            <div className="relative aspect-square">
              <motion.div
                initial={{ rotate: 0 }}
                animate={{ rotate: 6 }}
                transition={{ duration: 0.9, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 bg-[#E63946] rounded-3xl"
              />
              <motion.div
                initial={{ rotate: 0 }}
                animate={{ rotate: -3 }}
                transition={{ duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 bg-white/10 backdrop-blur rounded-3xl border border-white/20"
              />
              <HeroSlideshow images={homepageImages} />
              <motion.div
                initial={{ opacity: 0, y: 18, scale: 0.9 }}
                animate={{ opacity: 1, y: [0, -6, 0], scale: 1 }}
                transition={{
                  opacity: { duration: 0.55, delay: 0.48 },
                  scale: { duration: 0.55, delay: 0.48, ease: [0.22, 1, 0.36, 1] },
                  y: { duration: 4.8, delay: 1, repeat: Infinity, ease: 'easeInOut' },
                }}
                className="absolute -bottom-6 -left-6 bg-white text-[#0A1F44] px-5 py-4 rounded-2xl shadow-xl z-10"
              >
                <div style={{ fontWeight: 900, fontSize: '32px', lineHeight: 1 }}>{activeProgramCount}</div>
                <div className="text-xs uppercase tracking-wider" style={{ fontWeight: 700 }}>
                  Program Aktif
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* marquee — two identical halves inside w-max for seamless -50% loop */}
        <div className="aora-marquee relative border-t border-white/10 overflow-hidden bg-[#E63946]">
          <div className="aora-marquee-track py-3">
            {[0, 1].map((groupIdx) => (
              <div key={groupIdx} className="flex shrink-0" aria-hidden={groupIdx === 1}>
                {Array(4)
                  .fill(0)
                  .map((_, i) => (
                    <span
                      key={`${groupIdx}-${i}`}
                      className="mx-8 text-white inline-flex shrink-0 items-center gap-3 whitespace-nowrap"
                      style={{ fontWeight: 800, letterSpacing: '0.1em' }}
                    >
                      BARISTA <Star className="w-3 h-3 shrink-0" fill="white" /> MENARI{' '}
                      <Star className="w-3 h-3 shrink-0" fill="white" /> BATIK{' '}
                      <Star className="w-3 h-3 shrink-0" fill="white" /> MELUKIS{' '}
                      <Star className="w-3 h-3 shrink-0" fill="white" /> KOMPUTER{' '}
                      <Star className="w-3 h-3 shrink-0" fill="white" />
                    </span>
                  ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tentang Kami */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-12 gap-10 items-start">
          <div className="md:col-span-5">
            <Reveal>
              <span
                className="inline-block px-3 py-1 bg-[#E63946]/10 text-[#E63946] rounded-full uppercase text-xs"
                style={{ fontWeight: 800, letterSpacing: '0.15em' }}
              >
                {aboutBadge}
              </span>
            </Reveal>
            <h2
              aria-label={aboutTitle}
              className="mt-4 text-[#0A1F44]"
              style={{
                fontWeight: 900,
                fontSize: 'clamp(36px, 5vw, 56px)',
                lineHeight: 1.02,
                letterSpacing: '-0.03em',
              }}
            >
              <ScrambleReveal text={aboutTitle} />
            </h2>
          </div>
          <div className="md:col-span-7">
            <Reveal delay={0.06}>
              <p className="text-[#0A1F44]/80 text-lg leading-relaxed">
                {aboutText ||
                  'Aora adalah Lembaga Kursus yang membentuk individu berdaya saing melalui kombinasi lifeskill praktis dan ekspresi seni. Kami percaya setiap orang punya potensi luar biasa yang perlu diberi ruang untuk berkembang.'}
              </p>
            </Reveal>
            <Reveal delay={0.16}>
              <p className="text-[#0A1F44]/70 mt-4 leading-relaxed">
                {aboutSub}
              </p>
            </Reveal>
            <Reveal delay={0.26}>
              <button
                onClick={() => onNavigate('profil')}
                className="mt-7 inline-flex items-center gap-2 text-[#E63946] hover:gap-4 transition-all"
                style={{ fontWeight: 800 }}
              >
                Selengkapnya <ArrowRight className="w-5 h-5" />
              </button>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Program Kami */}
      <section className="py-24 bg-[#F7F7F9]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-end justify-between flex-wrap gap-4 mb-12">
            <div>
              <Reveal>
                <span
                  className="inline-block px-3 py-1 bg-[#0A1F44] text-white rounded-full uppercase text-xs"
                  style={{ fontWeight: 800, letterSpacing: '0.15em' }}
                >
                  {featuredBadge}
                </span>
              </Reveal>
              <Reveal delay={0.08}>
                <h2
                  className="mt-4 text-[#0A1F44]"
                  style={{
                    fontWeight: 900,
                    fontSize: 'clamp(36px, 5vw, 56px)',
                    lineHeight: 1,
                    letterSpacing: '-0.03em',
                  }}
                >
                  {featuredTitle}
                </h2>
              </Reveal>
            </div>
            <Reveal delay={0.16}>
              <button
                onClick={() => onNavigate('program')}
                className="inline-flex items-center gap-2 text-[#0A1F44] border-2 border-[#0A1F44] px-5 py-2.5 rounded-full hover:bg-[#0A1F44] hover:text-white transition-all"
                style={{ fontWeight: 700 }}
              >
                Lihat Semua <ArrowRight className="w-4 h-4" />
              </button>
            </Reveal>
          </div>
          {featuredPrograms.length > 0 && (
            <div className="grid md:grid-cols-3 gap-6">
              {featuredPrograms.map((program, index) => (
                <Reveal
                  key={program.id}
                  direction="tilt"
                  tilt={index % 2 === 0 ? -2 : 2}
                  delay={index * 0.1}
                  className="h-full"
                >
                  <ProgramCard
                    title={program.title}
                    desc={program.description}
                    img={program.image_url}
                    accent={program.accent || index === 1}
                    onClick={() => onNavigate('program')}
                  />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Testimoni */}
      {testimonials.length > 0 && (
        <section className="py-24 bg-white overflow-hidden">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center mb-14">
              <Reveal>
                <span
                  className="inline-flex items-center gap-2 px-3 py-1 bg-[#E63946]/10 text-[#E63946] rounded-full uppercase text-xs"
                  style={{ fontWeight: 800, letterSpacing: '0.15em' }}
                >
                  <MessageSquareQuote className="w-4 h-4" />
                  {testiBadge}
                </span>
              </Reveal>
              <h2
                aria-label={testiTitle}
                className="mt-4 text-[#0A1F44]"
                style={{
                  fontWeight: 900,
                  fontSize: 'clamp(36px, 5vw, 56px)',
                  lineHeight: 1,
                  letterSpacing: '-0.03em',
                }}
              >
                <ScrambleReveal text={testiTitle} />
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-5">
              {testimonials.slice(0, 10).map((item, index) => (
                <Reveal
                  key={item.id}
                  direction={index % 2 === 0 ? 'left' : 'right'}
                  delay={(index % 5) * 0.08}
                >
                  <TestimonialCard item={item} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="bg-[#0A1F44] text-white py-20 relative overflow-hidden">
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-20 w-[400px] h-[400px] rounded-full bg-[#E63946]/20 blur-3xl"
          animate={{ x: [0, 42, 0], y: [0, -20, 0], scale: [1, 1.12, 1] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 -right-24 w-[440px] h-[440px] rounded-full bg-white/[0.06] blur-3xl"
          animate={{ x: [0, -36, 0], y: [0, 28, 0], scale: [1.05, 0.94, 1.05] }}
          transition={{ duration: 22, delay: 1, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <Reveal direction="tilt" tilt={-5}>
            <Sparkles className="w-10 h-10 text-[#E63946] mx-auto mb-4" />
          </Reveal>
          <Reveal delay={0.08}>
            <h2
              style={{
                fontWeight: 900,
                fontSize: 'clamp(36px, 5vw, 56px)',
                lineHeight: 1,
                letterSpacing: '-0.03em',
              }}
            >
              {ctaTitle}
            </h2>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="mt-5 text-white/75 max-w-xl mx-auto">
              {ctaDesc}
            </p>
          </Reveal>
          <Reveal delay={0.24}>
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-8 inline-flex items-center gap-3 bg-[#25D366] hover:bg-[#1ebe5a] text-white px-8 py-4 rounded-full transition-all hover:scale-[1.02] shadow-lg shadow-[#25D366]/30"
              style={{ fontWeight: 800 }}
            >
              <WhatsAppIcon /> Chat WhatsApp Sekarang
            </a>
          </Reveal>
        </div>
      </section>
    </div>
  )
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function ScrambleReveal({ text, className = '' }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const isInView = useInView(ref, { once: true, amount: 0.35 })
  const [displayText, setDisplayText] = useState(text)

  useEffect(() => {
    setDisplayText(text)
  }, [text])

  useEffect(() => {
    if (!isInView) return

    const characters = Array.from(text)
    const letterCount = characters.filter(char => char.toLowerCase() !== char.toUpperCase()).length
    const totalFrames = Math.max(14, Math.min(24, letterCount))
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    let frame = 0

    const scramble = (resolvedLetters: number) => {
      let letterIndex = 0
      return characters.map(char => {
        if (char.toLowerCase() === char.toUpperCase()) return char
        const resolved = letterIndex < resolvedLetters
        letterIndex += 1
        if (resolved) return char
        const randomLetter = alphabet[Math.floor(Math.random() * alphabet.length)]
        return char === char.toUpperCase() ? randomLetter : randomLetter.toLowerCase()
      }).join('')
    }

    setDisplayText(scramble(0))
    const timer = window.setInterval(() => {
      frame += 1
      const resolvedLetters = Math.floor((frame / totalFrames) * letterCount)
      setDisplayText(scramble(resolvedLetters))
      if (frame >= totalFrames) {
        window.clearInterval(timer)
        setDisplayText(text)
      }
    }, 34)

    return () => window.clearInterval(timer)
  }, [isInView, text])

  return (
    <span ref={ref} className={className} aria-hidden="true">
      {displayText}
    </span>
  )
}

function ProgramCard({
  title,
  desc,
  img,
  accent,
  onClick,
}: {
  title: string
  desc: string
  img: string
  accent?: boolean
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="aora-card group rounded-3xl overflow-hidden h-full w-full flex flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E63946]"
    >
      <div className="aspect-[4/3] w-full overflow-hidden bg-[#F4F6FA]">
        <ImageWithFallback
          src={img}
          alt={title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
      </div>
      <div className="p-6 flex-1 flex flex-col w-full">
        <div
          className={`${accent ? 'aora-card-icon-red' : 'aora-card-icon'} w-12 h-12 rounded-xl flex items-center justify-center mb-4`}
        >
          <Sparkles className="w-6 h-6" />
        </div>
        <h3 className="aora-card-title" style={{ fontWeight: 900, fontSize: '22px', letterSpacing: '-0.02em' }}>
          {title}
        </h3>
        <p className="aora-card-muted mt-2 text-sm leading-relaxed flex-1">{desc}</p>
      </div>
    </button>
  )
}

function TestimonialCard({ item }: { item: Testimonial }) {
  return (
    <div className="aora-glow-card group relative rounded-3xl px-5 pt-8 pb-6 text-center h-full">
      <div className="relative z-10 mx-auto w-24 h-24 rounded-full p-1 bg-white shadow-md transition-transform duration-300 group-hover:scale-105">
        <ImageWithFallback
          src={item.image_url}
          alt={item.alumni_name}
          className="w-full h-full rounded-full object-cover"
        />
      </div>

      <h3 className="aora-card-title relative z-10 mt-5" style={{ fontWeight: 900, fontSize: 18, letterSpacing: '-0.02em' }}>
        {item.alumni_name}
      </h3>
      <p className="aora-card-accent relative z-10 mt-1 text-xs uppercase tracking-wider" style={{ fontWeight: 800 }}>
        {item.profile}
      </p>
      <p className="aora-card-muted relative z-10 mt-4 text-sm leading-relaxed">
        "{item.comment}"
      </p>
    </div>
  )
}

export function WhatsAppIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 0 1 8.413 3.488 11.824 11.824 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 0 0 1.51 5.26l.241.383-1.02 3.722 3.758-.964zM17.5 14.382c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.298-.495.099-.198.05-.372-.025-.521-.075-.149-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01a1.1 1.1 0 0 0-.792.372c-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.71.306 1.263.489 1.694.626.712.226 1.36.194 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413z" />
    </svg>
  )
}
