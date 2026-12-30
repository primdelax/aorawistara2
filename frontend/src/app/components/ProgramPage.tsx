// src/app/components/ProgramPage.tsx
import { useEffect, useMemo, useState } from "react";
import { Clock, ImageOff, Zap, GraduationCap, Calendar, ArrowRight, Check } from "lucide-react";
import { programApi, type Program } from "../lib/api";
import { useSettings } from "../hooks/useSettings";
import { AmbientGlow, ScrollReveal } from "./ScrollReveal";

function getImageSrc(url: string | null): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `/api${url.startsWith("/") ? "" : "/"}${url}`;
}

interface ProgramTypeConfig {
  key: string;
  tag: string;
  label: string;
  photo: string;
  desc: string;
  icon: typeof Zap;
  features: string[];
  accentRed: boolean;
}

function ProgramTypeCard({
  pt,
  active,
  count,
  onSelect,
}: {
  pt: ProgramTypeConfig;
  active: boolean;
  count: number;
  onSelect: () => void;
}) {
  const Icon = pt.icon;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={`aora-card group rounded-3xl overflow-hidden flex flex-col text-left w-full h-full ${
        active ? "ring-2 ring-[#E63946] ring-offset-2 ring-offset-[#F4F6FA]" : ""
      }`}
    >
      <div className="relative h-44 w-full overflow-hidden bg-[#0A1F44]/5">
        <img
          src={pt.photo}
          alt={pt.label}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div
          className={`absolute top-4 left-4 w-11 h-11 rounded-xl flex items-center justify-center shadow-lg ${
            pt.accentRed ? "bg-[#E63946] text-white" : "bg-[#0A1F44] text-white"
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>
        <span
          className="absolute top-4 right-4 bg-white/95 text-[#0A1F44] text-[11px] px-3 py-1 rounded-full uppercase tracking-wider shadow-sm"
          style={{ fontWeight: 800 }}
        >
          {count} program
        </span>
      </div>

      <div className="p-7 flex flex-col flex-1 w-full">
        <span
          className="aora-card-accent text-[11px] uppercase tracking-widest mb-1.5"
          style={{ fontWeight: 800 }}
        >
          {pt.tag}
        </span>
        <h2
          className="aora-card-title mb-2.5"
          style={{ fontWeight: 900, fontSize: "clamp(22px, 2.4vw, 26px)", letterSpacing: "-0.03em", lineHeight: 1.15 }}
        >
          {pt.label}
        </h2>
        <p className="aora-card-muted text-sm leading-relaxed mb-5 flex-1">
          {pt.desc}
        </p>

        <ul className="space-y-2 mb-6">
          {pt.features.map((f) => (
            <li key={f} className="flex items-center gap-2.5 text-sm">
              <span className="aora-card-chip w-5 h-5 rounded-md flex items-center justify-center shrink-0">
                <Check className="w-3 h-3" />
              </span>
              <span className="aora-card-muted" style={{ fontWeight: 600 }}>{f}</span>
            </li>
          ))}
        </ul>

        <span
          className="aora-card-btn-soft inline-flex items-center gap-2 border px-4 py-2.5 rounded-xl text-xs w-fit"
          style={{ fontWeight: 800 }}
        >
          {active ? "Sedang Ditampilkan" : "Lihat Program"}
          <ArrowRight className="w-4 h-4" />
        </span>
      </div>
    </button>
  );
}

function ProgramCard({ program, index }: { program: Program; index: number }) {
  const [imgError, setImgError] = useState(false);
  const imageSrc = getImageSrc(program.image_url);

  return (
    <div className="aora-static-card rounded-2xl overflow-hidden flex flex-col h-full">
      <div className="relative h-48 bg-[#0A1F44]/5 overflow-hidden shrink-0">
        {imageSrc && !imgError ? (
          <img
            src={imageSrc}
            alt={program.title}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#0A1F44]/25">
            <ImageOff className="w-9 h-9" />
            <span className="text-xs font-semibold">Tidak ada gambar</span>
          </div>
        )}
        <div
          className="absolute top-3 left-3 w-8 h-8 rounded-full bg-[#0A1F44] text-white flex items-center justify-center text-xs tabular-nums"
          style={{ fontWeight: 900 }}
        >
          {String(index + 1).padStart(2, "0")}
        </div>
      </div>

      <div className="p-5 flex flex-col flex-1">
        {program.category_name && (
          <span className="aora-card-accent text-xs font-extrabold uppercase tracking-widest mb-1">
            {program.category_name}
          </span>
        )}
        <h3 className="aora-card-title mb-2" style={{ fontWeight: 900, fontSize: 19, letterSpacing: "-0.02em", lineHeight: 1.25 }}>
          {program.title}
        </h3>
        <div className="space-y-3 flex-1">
          {program.description && (
            <div>
              <p className="aora-card-accent text-[11px] uppercase tracking-widest mb-1" style={{ fontWeight: 900 }}>
                Ini program apa?
              </p>
              <p className="aora-card-muted text-sm leading-relaxed">
                {program.description}
              </p>
            </div>
          )}
          <div>
            <p className="aora-card-accent text-[11px] uppercase tracking-widest mb-1" style={{ fontWeight: 900 }}>
              Ngapain aja?
            </p>
            <p className="aora-card-muted text-sm leading-relaxed">
              Peserta belajar lewat praktik, pendampingan instruktur, dan pembuatan karya atau tugas sesuai fokus program.
            </p>
          </div>
        </div>

        {program.duration && (
          <div className="aora-card-divider aora-card-muted mt-4 pt-3 border-t flex items-center gap-1.5 text-sm">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>{program.duration}</span>
          </div>
        )}

        <div className="aora-card-divider mt-3 pt-3 border-t">
          <p className="aora-card-title text-xs uppercase tracking-widest mb-2" style={{ fontWeight: 900 }}>
            Jadwal Program
          </p>
          {program.schedules?.length ? (
            <div className="space-y-2">
              {program.schedules.map((schedule, scheduleIndex) => (
                <div key={schedule.id ?? scheduleIndex} className="aora-card-sub rounded-xl border px-3 py-2 text-sm">
                  <p className="aora-card-title" style={{ fontWeight: 800 }}>
                    {schedule.day} • {schedule.time}
                  </p>
                  {schedule.note && <p className="aora-card-muted text-xs mt-0.5">{schedule.note}</p>}
                </div>
              ))}
            </div>
          ) : (
            <p className="aora-card-muted text-sm">Jadwal akan segera diumumkan.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl overflow-hidden border border-[#0A1F44]/10 shadow-sm animate-pulse">
      <div className="h-44 bg-gray-200" />
      <div className="p-5 space-y-3">
        <div className="h-4 w-2/3 bg-gray-200 rounded" />
        <div className="h-3 w-full bg-gray-100 rounded" />
        <div className="h-3 w-5/6 bg-gray-100 rounded" />
      </div>
    </div>
  );
}

const VALID_PROGRAM_TYPES = new Set(["intensif", "short_course", "reguler"]);

const readProgramTypeFromUrl = (): string => {
  const raw = new URLSearchParams(window.location.search).get("jenis") || "";
  return VALID_PROGRAM_TYPES.has(raw) ? raw : "intensif";
};

export function ProgramPage() {
  const { settings } = useSettings();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string>(() => readProgramTypeFromUrl());

  const selectProgramType = (type: string) => {
    setSelectedType(type);
    const params = new URLSearchParams(window.location.search);
    params.set("jenis", type);
    window.history.replaceState(null, "", `/program?${params.toString()}`);
  };

  useEffect(() => {
    const onPopState = () => setSelectedType(readProgramTypeFromUrl());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const programTypes: ProgramTypeConfig[] = useMemo(
    () => [
      {
        key: "intensif",
        tag: "Intensif",
        label: settings.program_type_intensif_title || "Program Intensif",
        photo: "/program-intensif.png",
        desc:
          settings.program_type_intensif_desc ||
          "Program pembelajaran intensif dengan jadwal padat dan materi mendalam. Cocok untuk peserta yang ingin menguasai keahlian dalam waktu singkat.",
        icon: Zap,
        features: ["Jadwal harian terstruktur", "Bimbingan langsung instruktur", "Sertifikat kelulusan resmi"],
        accentRed: true,
      },
      {
        key: "short_course",
        tag: "Short Course",
        label: settings.program_type_short_course_title || "Short Course",
        photo: "/program-bimbel.png",
        desc:
          settings.program_type_short_course_desc ||
          "Kelas singkat yang fokus pada praktik kreatif dan hasil karya nyata. Cocok untuk peserta yang ingin belajar cepat lewat pengalaman langsung.",
        icon: GraduationCap,
        features: ["Program Membatik", "Fotografi"],
        accentRed: false,
      },
      {
        key: "reguler",
        tag: "Reguler",
        label: settings.program_type_reguler_title || "Program Reguler",
        photo: "/program-reguler.png",
        desc:
          settings.program_type_reguler_desc ||
          "Program pembelajaran rutin dengan jadwal fleksibel dan biaya terjangkau. Ideal bagi peserta yang ingin belajar konsisten tanpa tekanan waktu.",
        icon: Calendar,
        features: ["Jadwal fleksibel", "Biaya terjangkau", "Materi bertahap & terstruktur"],
        accentRed: false,
      },
    ],
    [settings]
  );

  const fetchPrograms = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await programApi.getAll({ status: "aktif" });
      setPrograms(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Program tidak tersedia");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrograms();
  }, []);

  const visiblePrograms = programs.filter((program) => program.program_type === selectedType);

  return (
    <div>
      {/* Hero */}
      <section className="bg-[#0A1F44] text-white py-20 relative overflow-hidden">
        <AmbientGlow className="absolute -top-20 -left-20 w-[400px] h-[400px] rounded-full bg-[#E63946]/20 blur-3xl pointer-events-none" driftX={-30} driftY={18} />
        <div className="relative max-w-7xl mx-auto px-6">
          <ScrollReveal>
            <span
              className="inline-block px-3 py-1 bg-[#E63946] text-white rounded-full uppercase text-xs"
              style={{ fontWeight: 800, letterSpacing: "0.15em" }}
            >
              {settings.program_hero_badge || "Program & Pelatihan"}
            </span>
          </ScrollReveal>
          <ScrollReveal delay={0.08}>
            <h1
              className="mt-5"
              style={{ fontWeight: 900, fontSize: "clamp(44px, 7vw, 80px)", lineHeight: 0.98, letterSpacing: "-0.04em" }}
            >
              {settings.program_hero_title || "Program Kami"}
            </h1>
          </ScrollReveal>
          <ScrollReveal delay={0.16}>
            <p className="mt-5 text-white/75 max-w-2xl leading-relaxed">
              {settings.program_hero_desc ||
                "Pilihan pelatihan untuk membentuk lifeskill dan jati diri. Pilih program yang sesuai dengan passionmu dan jadilah luar biasa."}
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* 3 Program Type Cards — Interaktif klik-able, Putih -> Navy saat hover */}
      <section className="py-16 bg-[#F4F6FA]">
        <div className="max-w-7xl mx-auto px-6">
          <ScrollReveal className="mb-10">
            <p className="text-[#E63946] text-xs font-extrabold uppercase tracking-widest mb-2">
              {settings.program_types_badge || "Jenis Program"}
            </p>
            <h2
              className="text-[#0A1F44]"
              style={{ fontWeight: 900, fontSize: "clamp(28px, 4vw, 42px)", letterSpacing: "-0.03em", lineHeight: 1.08 }}
            >
              {settings.program_types_title || "Temukan Program yang Tepat"}
            </h2>
            <p className="text-[#0A1F44]/65 mt-2 max-w-xl text-sm leading-relaxed">
              {settings.program_types_desc ||
                "Tiga jenis program pelatihan yang dirancang untuk berbagai kebutuhan dan gaya belajar."}
            </p>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {programTypes.map((pt, i) => {
              const count = programs.filter((program) => program.program_type === pt.key).length;
              return (
                <ScrollReveal key={pt.key} direction="tilt" tilt={i === 1 ? 1.5 : -1.5} delay={i * 0.08} className="h-full">
                  <ProgramTypeCard
                    pt={pt}
                    active={selectedType === pt.key}
                    count={count}
                    onSelect={() => selectProgramType(pt.key)}
                  />
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {!error && (
        <section id="program-list" className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-6">
            {loading ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
              </div>
            ) : visiblePrograms.length === 0 ? (
              <ScrollReveal className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-16 h-16 rounded-full bg-[#0A1F44]/5 flex items-center justify-center mb-4">
                  <ImageOff className="w-8 h-8 text-[#0A1F44]/30" />
                </div>
                <p className="text-[#0A1F44] font-black text-lg mb-2">Belum ada program</p>
                <p className="text-[#0A1F44]/55 text-sm">Program untuk jenis ini belum tersedia. Silakan cek kembali nanti.</p>
              </ScrollReveal>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {visiblePrograms.map((program, i) => (
                  <ScrollReveal key={program.id} direction="tilt" tilt={i % 2 === 0 ? -1.5 : 1.5} delay={(i % 3) * 0.08} className="h-full">
                    <ProgramCard program={program} index={i} />
                  </ScrollReveal>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
