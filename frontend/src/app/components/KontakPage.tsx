import type { ReactNode } from "react";
import { MapPin, Mail, Phone, Instagram, Facebook, Clock, Youtube } from "lucide-react";
import { WhatsAppIcon } from "./HomePage";
import { TikTokIcon } from "./Footer";
import { useSettings, buildWhatsAppUrl, DEFAULT_SETTINGS } from "../hooks/useSettings";
import { AmbientGlow, ScrollReveal } from "./ScrollReveal";

const socialUrl = (platform: "instagram" | "facebook" | "youtube" | "tiktok", value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("http")) return trimmed;

  const clean = trimmed.replace(/^@/, "");
  if (platform === "instagram") return `https://instagram.com/${clean}`;
  if (platform === "facebook") return `https://facebook.com/${clean}`;
  if (platform === "youtube") return `https://youtube.com/@${clean}`;
  return `https://tiktok.com/@${clean}`;
};

const socialLabel = (value: string, fallback: string) => {
  if (!value) return fallback;
  return value
    .replace(/^https?:\/\/(www\.)?/i, "")
    .replace(/^(instagram|facebook|youtube|tiktok)\.com\/?/i, "")
    .replace(/\/$/, "");
};

export function KontakPage() {
  const { settings } = useSettings();

  const phone = settings.phone || DEFAULT_SETTINGS.phone;
  const email = settings.email || DEFAULT_SETTINGS.email;
  const address = settings.address || DEFAULT_SETTINGS.address;
  const hours = settings.operational_hours || DEFAULT_SETTINGS.operational_hours;
  const mapLink = settings.maps_url || DEFAULT_SETTINGS.maps_url;
  const mapEmbed = `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;
  const waUrl = buildWhatsAppUrl(phone);

  return (
    <div>
      <section className="bg-[#0A1F44] text-white py-20 relative overflow-hidden">
        <AmbientGlow className="pointer-events-none absolute -top-20 right-1/3 w-[400px] h-[400px] rounded-full bg-[#E63946]/20 blur-3xl" driftX={-28} />
        <div className="relative max-w-7xl mx-auto px-6">
          <ScrollReveal>
            <span className="inline-block px-3 py-1 bg-[#E63946] text-white rounded-full uppercase text-xs" style={{ fontWeight: 800, letterSpacing: "0.15em" }}>
              {settings.kontak_hero_badge || "Hubungi Kami"}
            </span>
          </ScrollReveal>
          <ScrollReveal delay={0.08}>
            <h1 className="mt-5" style={{ fontWeight: 900, fontSize: "clamp(44px, 7vw, 80px)", lineHeight: 0.98, letterSpacing: "-0.04em" }}>
              {settings.kontak_hero_title || "Mari Terhubung"}
            </h1>
          </ScrollReveal>
          <ScrollReveal delay={0.16}>
            <p className="mt-5 text-white/75 max-w-2xl">
              {settings.kontak_hero_desc || "Tim Aora siap menjawab pertanyaanmu. Konsultasi gratis dan respon cepat via WhatsApp."}
            </p>
          </ScrollReveal>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-10">
          <div>
            <ScrollReveal direction="tilt" tilt={-2}>
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="block bg-[#25D366] hover:bg-[#1ebe5a] text-white rounded-3xl p-8 transition-all hover:scale-[1.01] shadow-xl shadow-[#25D366]/20"
            >
              <div className="flex items-center gap-5">
                <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
                  <WhatsAppIcon className="w-8 h-8" />
                </div>
                <div>
                  <p className="uppercase text-xs tracking-widest opacity-80" style={{ fontWeight: 800 }}>Chat Langsung</p>
                  <p style={{ fontWeight: 900, fontSize: "28px", letterSpacing: "-0.02em" }}>WhatsApp Kami</p>
                  <p className="opacity-90">{phone}</p>
                </div>
              </div>
            </a>
            </ScrollReveal>

            <ScrollReveal delay={0.08}>
            <div className="aora-static-card mt-6 rounded-3xl p-8">
              <h3 className="aora-card-title" style={{ fontWeight: 900, fontSize: "22px", letterSpacing: "-0.02em" }}>
                Informasi Kontak
              </h3>
              <div className="mt-5 space-y-4">
                <ScrollReveal><ContactRow icon={<MapPin />} label="Alamat" value={address} /></ScrollReveal>
                <ScrollReveal delay={0.05}><ContactRow icon={<Mail />} label="Email" value={email} href={`mailto:${email}`} /></ScrollReveal>
                <ScrollReveal delay={0.1}><ContactRow icon={<Phone />} label="Telepon" value={phone} href={waUrl} /></ScrollReveal>
                <ScrollReveal delay={0.15}><ContactRow icon={<Clock />} label="Jam Operasional" value={hours} /></ScrollReveal>
              </div>
            </div>
            </ScrollReveal>

            <ScrollReveal delay={0.16}>
            <div className="aora-static-card mt-6 rounded-3xl p-8">
              <h3 className="aora-card-accent uppercase text-xs tracking-widest" style={{ fontWeight: 800, letterSpacing: "0.2em" }}>
                Sosial Media
              </h3>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <SocialRow
                  icon={<Instagram />}
                  label="Instagram"
                  value={socialLabel(settings.instagram, "Instagram")}
                  href={socialUrl("instagram", settings.instagram || "")}
                />
                <SocialRow
                  icon={<TikTokIcon className="w-5 h-5" />}
                  label="TikTok"
                  value={socialLabel(settings.tiktok, "TikTok")}
                  href={socialUrl("tiktok", settings.tiktok || "")}
                />
                <SocialRow
                  icon={<Facebook />}
                  label="Facebook"
                  value={socialLabel(settings.facebook, "Facebook")}
                  href={socialUrl("facebook", settings.facebook || "")}
                />
                <SocialRow
                  icon={<Youtube />}
                  label="YouTube"
                  value={socialLabel(settings.youtube, "YouTube")}
                  href={socialUrl("youtube", settings.youtube || "")}
                />
              </div>
            </div>
            </ScrollReveal>
          </div>

          <div className="lg:sticky lg:top-28 h-fit">
            <ScrollReveal direction="tilt" tilt={2}>
            <div className="rounded-3xl overflow-hidden border-2 border-[#0A1F44]/10 bg-[#F7F7F9] aspect-[4/5] relative">
              <iframe
                title="AORA Map"
                src={mapEmbed}
                className="w-full h-full"
                style={{ border: 0 }}
                loading="lazy"
              />
              <div className="aora-static-card absolute top-4 left-4 px-4 py-3 rounded-2xl shadow-xl">
                <p className="aora-card-accent uppercase text-xs" style={{ fontWeight: 800, letterSpacing: "0.15em" }}>Lokasi</p>
                <p className="aora-card-title text-sm" style={{ fontWeight: 800 }}>{address}</p>
                <a href={mapLink} target="_blank" rel="noreferrer" className="aora-card-accent text-xs mt-1 inline-block hover:underline" style={{ fontWeight: 800 }}>
                  Buka Google Maps
                </a>
              </div>
            </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      <section className="bg-[#0A1F44] text-white py-20 relative overflow-hidden">
        <AmbientGlow className="pointer-events-none absolute -top-20 left-1/4 w-[500px] h-[500px] rounded-full bg-[#E63946]/15 blur-3xl" duration={20} driftX={36} driftY={-18} />
        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <ScrollReveal>
          <h2 style={{ fontWeight: 900, fontSize: "clamp(36px, 5vw, 56px)", lineHeight: 1.02, letterSpacing: "-0.03em" }}>
            {settings.kontak_cta_title || "Siap memulai perjalanan luar biasa?"}
          </h2>
          </ScrollReveal>
          <ScrollReveal delay={0.08}>
          <p className="mt-5 text-white/75 max-w-xl mx-auto">
            {settings.kontak_cta_desc || "Tim kami akan membantumu memilih program yang paling sesuai. Gratis dan tanpa komitmen."}
          </p>
          </ScrollReveal>
          <ScrollReveal delay={0.16}>
          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-8 inline-flex items-center gap-3 bg-white text-[#0A1F44] px-8 py-4 rounded-full transition-all hover:scale-[1.02] hover:bg-[#E63946] hover:text-white shadow-xl"
            style={{ fontWeight: 800 }}
          >
            <WhatsAppIcon /> Hubungi Kami via WhatsApp
          </a>
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
}

function ContactRow({ icon, label, value, href }: { icon: ReactNode; label: string; value: string; href?: string }) {
  return (
    <div className="flex items-start gap-4">
      <div className="aora-card-icon-red w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div>
        <p className="aora-card-muted uppercase text-xs" style={{ fontWeight: 700, letterSpacing: "0.15em" }}>{label}</p>
        {href ? (
          <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel={href.startsWith("http") ? "noreferrer" : undefined} className="aora-card-title hover:underline" style={{ fontWeight: 700 }}>
            {value}
          </a>
        ) : (
          <p className="aora-card-title" style={{ fontWeight: 700 }}>{value}</p>
        )}
      </div>
    </div>
  );
}

function SocialRow({ icon, label, value, href }: { icon: ReactNode; label: string; value: string; href: string }) {
  if (!href) return null;

  return (
    <a href={href} target="_blank" rel="noreferrer" className="aora-card-sub flex items-center gap-3 border hover:border-[#E63946] transition-colors rounded-xl px-4 py-3">
      <div className="aora-card-accent shrink-0">{icon}</div>
      <div className="min-w-0">
        <p className="aora-card-muted text-xs uppercase" style={{ fontWeight: 700, letterSpacing: "0.1em" }}>{label}</p>
        <p className="aora-card-title text-sm truncate" style={{ fontWeight: 700 }}>{value}</p>
      </div>
    </a>
  );
}
