// src/app/components/ProfilPage.tsx
// ✅ site_name, tagline, about_text dari settings API

import { Logo } from './Logo'
import { ImageWithFallback } from './figma/ImageWithFallback'
import { Award, Users, Sparkles, Heart, Target, Eye } from 'lucide-react'
import { useSettings } from '../hooks/useSettings'
import { AmbientGlow, ScrollReveal } from './ScrollReveal'

export function ProfilPage() {
  const { settings } = useSettings()

  const siteName      = settings.site_name || 'Aora'
  const tagline       = settings.tagline || 'Kami Beda Tapi Luar Biasa'
  const aboutText     = settings.about_text || ''
  const heroTitle     = settings.profil_hero_title || `Tentang ${siteName}`
  const heroDesc      = settings.profil_hero_desc || 'Lembaga Kursus yang membentuk pribadi unggul melalui lifeskill dan seni.'
  const aboutBadge    = settings.profil_about_badge || 'Tentang Kami'
  const aboutTitle    = settings.profil_about_title || 'Kami Beda Tapi Luar Biasa.'
  const visimisiBadge = settings.profil_visimisi_badge || 'Arah Kami'
  const visimisiTitle = settings.profil_visimisi_title || 'Visi & Misi'
  const visiText      = settings.profil_visi_text || 'Menjadi lembaga pelatihan terdepan yang melahirkan pribadi luar biasa — kreatif, kompeten, dan percaya diri.'
  const whyBadge      = settings.profil_why_badge || 'Keunggulan'
  const whyTitle      = settings.profil_why_title || 'Mengapa Memilih AORA?'

  return (
    <div>
      {/* HERO */}
      <section className="relative bg-[#0A1F44] text-white py-24 overflow-hidden">
        <AmbientGlow className="pointer-events-none absolute -top-20 right-10 w-[400px] h-[400px] rounded-full bg-[#E63946]/20 blur-3xl" />
        <div className="relative max-w-7xl mx-auto px-6 text-center">
          <ScrollReveal direction="tilt" tilt={-3}>
            <div className="inline-block bg-white px-4 py-3 rounded-2xl mb-8">
              <Logo className="h-16" />
            </div>
          </ScrollReveal>
          <ScrollReveal delay={0.08}>
            <h1
              style={{
                fontWeight: 900,
                fontSize: 'clamp(44px, 7vw, 80px)',
                lineHeight: 0.95,
                letterSpacing: '-0.04em',
              }}
            >
              {heroTitle}
            </h1>
          </ScrollReveal>
          <ScrollReveal delay={0.16}>
            <p className="mt-6 text-white/75 max-w-2xl mx-auto text-lg">
              {heroDesc}
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* Tentang Kami */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-14 items-center">
          <ScrollReveal direction="left">
          <div>
            <span
              className="inline-block px-3 py-1 bg-[#E63946]/10 text-[#E63946] rounded-full uppercase text-xs"
              style={{ fontWeight: 800, letterSpacing: '0.15em' }}
            >
              {aboutBadge}
            </span>
            <h2
              className="mt-4 text-[#0A1F44]"
              style={{
                fontWeight: 900,
                fontSize: 'clamp(36px, 5vw, 56px)',
                lineHeight: 1.02,
                letterSpacing: '-0.03em',
              }}
            >
              {aboutTitle}
            </h2>
            <p className="mt-6 text-[#0A1F44]/80 leading-relaxed">
              {aboutText ||
                `${siteName} hadir sebagai Lembaga Kursus yang menggabungkan lifeskill vokasi dengan ekspresi seni budaya. Kami percaya pendidikan tidak hanya tentang ijazah — tetapi tentang membangun karakter, kepercayaan diri, dan lifeskill yang siap pakai di dunia nyata.`}
            </p>
            <p className="mt-4 text-[#0A1F44]/80 leading-relaxed">
              Dengan tagline{' '}
              <span className="text-[#E63946]" style={{ fontWeight: 800 }}>
                &ldquo;{tagline}&rdquo;
              </span>
              , kami merayakan keunikan setiap peserta. Mulai dari pelatihan barista profesional,
              seni menari tradisional dan modern, batik, melukis, hingga komputer dan personality —
              setiap program dirancang untuk membentuk pribadi yang berdaya saing dan berbudaya.
            </p>
            <p className="mt-4 text-[#0A1F44]/80 leading-relaxed">
              Komunitas kami tumbuh dari kepercayaan masyarakat dan dedikasi pengajar yang
              berpengalaman.
            </p>
          </div>
          </ScrollReveal>
          <ScrollReveal direction="tilt" tilt={3}>
          <div className="relative">
            <div className="absolute -top-6 -right-6 w-40 h-40 bg-[#E63946] rounded-3xl rotate-12" />
            <div className="absolute -bottom-6 -left-6 w-32 h-32 bg-[#0A1F44] rounded-3xl -rotate-6" />
            <div className="relative aspect-[4/5] rounded-3xl overflow-hidden">
              <ImageWithFallback
                src="https://images.unsplash.com/photo-1615949394813-ba42de383eb4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080"
                alt="AORA"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Visi & Misi */}
      <section className="py-24 bg-[#F7F7F9]">
        <div className="max-w-7xl mx-auto px-6">
          <ScrollReveal className="text-center mb-14">
            <span
              className="inline-block px-3 py-1 bg-[#0A1F44] text-white rounded-full uppercase text-xs"
              style={{ fontWeight: 800, letterSpacing: '0.15em' }}
            >
              {visimisiBadge}
            </span>
            <h2
              className="mt-4 text-[#0A1F44]"
              style={{
                fontWeight: 900,
                fontSize: 'clamp(36px, 5vw, 56px)',
                lineHeight: 1,
                letterSpacing: '-0.03em',
              }}
            >
              {visimisiTitle}
            </h2>
          </ScrollReveal>

          <ScrollReveal direction="tilt" tilt={-1} delay={0.08} className="mb-8">
          <div className="aora-static-card rounded-3xl p-10 md:p-14 relative overflow-hidden">
            <div className="relative">
              <div className="inline-flex items-center gap-3 mb-4">
                <Eye className="aora-card-accent w-7 h-7" />
                <span
                  className="aora-card-accent uppercase tracking-widest"
                  style={{ fontWeight: 800, letterSpacing: '0.2em' }}
                >
                  Visi
                </span>
              </div>
              <p
                className="aora-card-title"
                style={{
                  fontWeight: 800,
                  fontSize: 'clamp(24px, 3vw, 36px)',
                  lineHeight: 1.2,
                  letterSpacing: '-0.02em',
                }}
              >
                {visiText}
              </p>
            </div>
          </div>
          </ScrollReveal>

          <div className="grid md:grid-cols-2 gap-6">
            <ScrollReveal><MissionCard num="01" title="Pelatihan Berkualitas" desc="Menyelenggarakan pelatihan berbasis praktik dengan kurikulum yang terus diperbarui sesuai kebutuhan industri." /></ScrollReveal>
            <ScrollReveal delay={0.08}><MissionCard num="02" title="Pengembangan Karakter" desc="Membangun pribadi berdaya saing yang berani tampil beda dengan integritas dan kepercayaan diri." /></ScrollReveal>
            <ScrollReveal delay={0.16}><MissionCard num="03" title="Pelestarian Budaya" desc="Menjadi rumah bagi seni dan budaya lokal melalui program menari, batik, dan ekspresi kreatif lainnya." /></ScrollReveal>
            <ScrollReveal delay={0.24}><MissionCard num="04" title="Komunitas yang Kuat" desc="Menumbuhkan jaringan alumni dan komunitas yang saling mendukung di dunia kerja dan kehidupan." /></ScrollReveal>
          </div>
        </div>
      </section>

      {/* Mengapa AORA */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <ScrollReveal className="text-center mb-14">
            <span
              className="inline-block px-3 py-1 bg-[#E63946]/10 text-[#E63946] rounded-full uppercase text-xs"
              style={{ fontWeight: 800, letterSpacing: '0.15em' }}
            >
              {whyBadge}
            </span>
            <h2
              className="mt-4 text-[#0A1F44]"
              style={{
                fontWeight: 900,
                fontSize: 'clamp(36px, 5vw, 56px)',
                lineHeight: 1,
                letterSpacing: '-0.03em',
              }}
            >
              {whyTitle}
            </h2>
          </ScrollReveal>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <ScrollReveal direction="tilt" tilt={-2}><FeatureCard icon={<Sparkles />} title="Beragam Program" desc="Dari barista hingga seni budaya — pilihan luas sesuai minat dan bakat." /></ScrollReveal>
            <ScrollReveal direction="tilt" tilt={2} delay={0.08}><FeatureCard icon={<Award />} title="Pengajar Berpengalaman" desc="Praktisi profesional yang membimbing langsung dengan standar industri." /></ScrollReveal>
            <ScrollReveal direction="tilt" tilt={-2} delay={0.16}><FeatureCard icon={<Users />} title="Berbasis Komunitas" desc="Bergabung dengan komunitas alumni yang aktif dan saling mendukung." /></ScrollReveal>
            <ScrollReveal direction="tilt" tilt={2} delay={0.24}><FeatureCard icon={<Heart />} title="Berkarakter & Kreatif" desc="Lebih dari sekadar skill — kami membentuk pribadi luar biasa." /></ScrollReveal>
          </div>
        </div>
      </section>
    </div>
  )
}

function MissionCard({ num, title, desc }: { num: string; title: string; desc: string }) {
  return (
    <div className="aora-static-card rounded-3xl p-8 h-full">
      <div className="flex items-start gap-5">
        <span
          className="aora-card-accent tabular-nums"
          style={{ fontWeight: 900, fontSize: '40px', letterSpacing: '-0.04em', lineHeight: 1 }}
        >
          {num}
        </span>
        <div>
          <h3
            className="aora-card-title"
            style={{ fontWeight: 900, fontSize: '20px', letterSpacing: '-0.02em' }}
          >
            {title}
          </h3>
          <p className="aora-card-muted mt-2 text-sm leading-relaxed">{desc}</p>
        </div>
      </div>
    </div>
  )
}

function FeatureCard({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode
  title: string
  desc: string
}) {
  return (
    <div className="aora-static-card rounded-3xl p-7 h-full">
      <div className="aora-card-icon-red w-14 h-14 rounded-2xl flex items-center justify-center mb-5">
        {icon}
      </div>
      <h3
        style={{ fontWeight: 900, fontSize: '20px', letterSpacing: '-0.02em' }}
        className="aora-card-title"
      >
        {title}
      </h3>
      <p className="aora-card-muted mt-2 text-sm leading-relaxed">{desc}</p>
    </div>
  )
}
