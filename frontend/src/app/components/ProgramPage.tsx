// src/app/components/ProgramPage.tsx
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Clock, ImageOff, Zap, GraduationCap, Calendar, ArrowRight, Check, RefreshCw } from "lucide-react";
import { programApi, type Program } from "../lib/api";
import { useSettings } from "../hooks/useSettings";
import { AmbientGlow, ScrollReveal } from "./ScrollReveal";

type ProgramTypeKey = "intensif" | "short_course" | "reguler";

const DEFAULT_TYPE_PHOTOS: Record<ProgramTypeKey, string> = {
  intensif: "/program-intensif.png",
  short_course: "/program-bimbel.png",
  reguler: "/program-reguler.png",
};

const VALID_PROGRAM_TYPES = new Set<ProgramTypeKey>(["intensif", "short_course", "reguler"]);
const ARROW_HALF_WIDTH = 18; // 36px wide downward navy triangle

const readProgramTypeFromUrl = (): ProgramTypeKey | null => {
  const raw = (new URLSearchParams(window.location.search).get("jenis") || "") as ProgramTypeKey;
  return VALID_PROGRAM_TYPES.has(raw) ? raw : null;
};

function getImageSrc(url: string | null): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `/api${url.startsWith("/") ? "" : "/"}${url}`;
}

interface ProgramTypeConfig {
  key: ProgramTypeKey;
  tag: string;
  label: string;
  photo: string;
  fallbackPhoto: string;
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
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [pt.photo]);

  const photoSrc = imgFailed ? pt.fallbackPhoto : pt.photo;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      aria-controls={active ? "program-list" : undefined}
      data-program-type-card={pt.key}
      className={`aora-card group rounded-3xl overflow-hidden flex flex-col text-left w-full h-full ${
        active ? "is-selected" : ""
      }`}
    >
      <div className="relative h-44 w-full overflow-hidden bg-[#0A1F44]/5 shrink-0">
        <img
          src={photoSrc}
          alt={pt.label}
          onError={() => {
            if (!imgFailed) setImgFailed(true);
          }}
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
    <div className="aora-static-card border-0 rounded-2xl overflow-hidden flex flex-col h-full shadow-xl shadow-black/20">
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
    <div className="bg-white rounded-2xl overflow-hidden border border-white/20 shadow-lg animate-pulse">
      <div className="h-44 bg-gray-200" />
      <div className="p-5 space-y-3">
        <div className="h-4 w-2/3 bg-gray-200 rounded" />
        <div className="h-3 w-full bg-gray-100 rounded" />
        <div className="h-3 w-5/6 bg-gray-100 rounded" />
      </div>
    </div>
  );
}

export function ProgramPage() {
  const { settings } = useSettings();
  const reduceMotion = useReducedMotion();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<ProgramTypeKey | null>(() => readProgramTypeFromUrl());

  const gridRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Partial<Record<ProgramTypeKey, HTMLDivElement | null>>>({});
  const panelRef = useRef<HTMLElement | null>(null);
  const hadSelectionRef = useRef<boolean>(selectedType !== null);
  const [arrowX, setArrowX] = useState<number | null>(null);

  const selectProgramType = (type: ProgramTypeKey) => {
    // Klik ulang kartu yang sama: tetap terbuka agar tidak tertutup tak sengaja (ramah mobile)
    setSelectedType(type);
    const params = new URLSearchParams(window.location.search);
    params.set("jenis", type);
    window.history.replaceState(null, "", `/program?${params.toString()}`);

    // Bila panel berada di luar layar saat pertama dibuka, gulir lembut agar kartu terpilih,
    // panah segitiga navy, dan bagian atas panel navy terlihat bersamaan.
    if (!hadSelectionRef.current) {
      window.setTimeout(() => {
        const el = panelRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const minVisiblePanel = 260;
        if (rect.top > window.innerHeight - minVisiblePanel) {
          const delta = Math.min(
            rect.top - (window.innerHeight - minVisiblePanel - 40),
            rect.top - 96
          );
          if (delta > 0) {
            window.scrollBy({
              top: delta,
              behavior: reduceMotion ? "auto" : "smooth",
            });
          }
        }
      }, 90);
    }
  };

  useEffect(() => {
    const onPopState = () => setSelectedType(readProgramTypeFromUrl());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const updateArrowPosition = useCallback(() => {
    if (!selectedType || !gridRef.current) {
      setArrowX(null);
      return;
    }
    const cardEl = cardRefs.current[selectedType];
    if (!cardEl) return;
    const gridRect = gridRef.current.getBoundingClientRect();
    const cardRect = cardEl.getBoundingClientRect();
    const center = cardRect.left - gridRect.left + cardRect.width / 2;
    setArrowX(Math.round(center - ARROW_HALF_WIDTH));
  }, [selectedType]);

  useLayoutEffect(() => {
    updateArrowPosition();
  }, [updateArrowPosition]);

  useEffect(() => {
    if (selectedType !== null) {
      hadSelectionRef.current = true;
    } else {
      hadSelectionRef.current = false;
    }
  }, [selectedType]);

  useEffect(() => {
    const gridEl = gridRef.current;
    if (!gridEl) return;

    const handleResize = () => updateArrowPosition();
    window.addEventListener("resize", handleResize);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(handleResize);
      observer.observe(gridEl);
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      observer?.disconnect();
    };
  }, [updateArrowPosition]);

  const programTypes: ProgramTypeConfig[] = useMemo(
    () => [
      {
        key: "intensif",
        tag: "Intensif",
        label: settings.program_type_intensif_title || "Program Intensif",
        photo: settings.program_type_intensif_image || DEFAULT_TYPE_PHOTOS.intensif,
        fallbackPhoto: DEFAULT_TYPE_PHOTOS.intensif,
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
        photo: settings.program_type_short_course_image || DEFAULT_TYPE_PHOTOS.short_course,
        fallbackPhoto: DEFAULT_TYPE_PHOTOS.short_course,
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
        photo: settings.program_type_reguler_image || DEFAULT_TYPE_PHOTOS.reguler,
        fallbackPhoto: DEFAULT_TYPE_PHOTOS.reguler,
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

  const selectedConfig = selectedType
    ? programTypes.find((pt) => pt.key === selectedType) ?? null
    : null;
  const visiblePrograms = selectedType
    ? programs.filter((program) => program.program_type === selectedType)
    : [];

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

      {/* 3 Program Type Cards — awal belum ada yang terpilih; klik -> stay navy + panah geser */}
      <section className={`pt-16 bg-[#F4F6FA] ${selectedType ? "pb-6" : "pb-20"}`}>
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

          <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {programTypes.map((pt, i) => {
              const active = selectedType === pt.key;
              const count = programs.filter((program) => program.program_type === pt.key).length;
              return (
                <div
                  key={pt.key}
                  ref={(el) => {
                    cardRefs.current[pt.key] = el;
                  }}
                  className="flex flex-col h-full"
                >
                  <ScrollReveal direction="tilt" tilt={i === 1 ? 1.5 : -1.5} delay={i * 0.08} className="h-full">
                    <ProgramTypeCard
                      pt={pt}
                      active={active}
                      count={count}
                      onSelect={() => selectProgramType(pt.key)}
                    />
                  </ScrollReveal>

                  {/* Panah indikator mobile di bawah kartu terpilih */}
                  <AnimatePresence>
                    {active && (
                      <motion.div
                        key={`mobile-arrow-${pt.key}`}
                        aria-hidden="true"
                        data-program-arrow-mobile={pt.key}
                        initial={reduceMotion ? false : { opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={{ duration: reduceMotion ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}
                        className="md:hidden flex justify-center pt-3 pb-1"
                      >
                        <div className="w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[14px] border-t-[#0A1F44]" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* Petunjuk tenang sebelum ada kartu yang dipilih */}
          {!selectedType && (
            <p className="mt-10 text-center text-sm text-[#0A1F44]/55 font-semibold">
              Pilih salah satu kartu jenis program di atas untuk melihat daftar program dan jadwalnya.
            </p>
          )}

          {/* Jalur panah segitiga navy desktop yang bergeser halus mengikuti kartu terpilih */}
          {selectedType && (
            <div className="hidden md:block relative h-10 mt-6" aria-hidden="true">
              {arrowX !== null && (
                <motion.div
                  data-program-arrow="desktop"
                  initial={reduceMotion ? false : { opacity: 0, y: -8, x: arrowX }}
                  animate={{ opacity: 1, y: 0, x: arrowX }}
                  transition={{
                    x: { duration: reduceMotion ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] },
                    opacity: { duration: reduceMotion ? 0 : 0.24 },
                    y: { duration: reduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] },
                  }}
                  style={{ position: "absolute", top: 10, left: 0 }}
                >
                  <div className="w-0 h-0 border-l-[18px] border-l-transparent border-r-[18px] border-r-transparent border-t-[18px] border-t-[#0A1F44]" />
                </motion.div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Panel daftar program full-width berlatar NAVY (hanya muncul setelah 1 kartu dipilih) */}
      <AnimatePresence>
        {selectedType && selectedConfig && (
          <motion.section
            ref={panelRef}
            id="program-list"
            role="region"
            aria-label={`Daftar ${selectedConfig.label}`}
            aria-live="polite"
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: reduceMotion ? 0 : 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full bg-[#0A1F44] py-16 overflow-hidden scroll-mt-20"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-32 -right-32 w-[420px] h-[420px] rounded-full bg-[#E63946]/15 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-32 -left-32 w-[420px] h-[420px] rounded-full bg-white/[0.05] blur-3xl"
            />

            <div className="relative max-w-7xl mx-auto px-6">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-10 pb-6 border-b border-white/15">
                <div>
                  <span
                    className="inline-block px-3 py-1 bg-[#E63946] text-white rounded-full uppercase text-[11px] tracking-widest mb-3"
                    style={{ fontWeight: 800 }}
                  >
                    {selectedConfig.tag}
                  </span>
                  <h3
                    className="text-white"
                    style={{ fontWeight: 900, fontSize: "clamp(26px, 3.6vw, 38px)", letterSpacing: "-0.03em", lineHeight: 1.08 }}
                  >
                    {selectedConfig.label}
                  </h3>
                </div>
                <span
                  className="bg-white/10 border border-white/20 text-white text-xs px-4 py-2 rounded-full tabular-nums"
                  style={{ fontWeight: 800 }}
                >
                  {loading ? "Memuat..." : `${visiblePrograms.length} program tersedia`}
                </span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedType}
                  initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{
                    opacity: 0,
                    y: reduceMotion ? 0 : -12,
                    transition: { duration: reduceMotion ? 0 : 0.18, ease: [0.4, 0, 1, 1] },
                  }}
                  transition={{ duration: reduceMotion ? 0 : 0.36, ease: [0.22, 1, 0.36, 1] }}
                >
                  {error ? (
                    <div className="max-w-lg mx-auto bg-white rounded-2xl p-6 text-center shadow-xl">
                      <p className="text-[#0A1F44] text-sm font-bold mb-4">{error}</p>
                      <button
                        type="button"
                        onClick={fetchPrograms}
                        className="inline-flex items-center gap-2 bg-[#E63946] hover:bg-[#c42d3a] text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-colors"
                      >
                        <RefreshCw className="w-4 h-4" /> Coba Lagi
                      </button>
                    </div>
                  ) : loading ? (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
                    </div>
                  ) : visiblePrograms.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 px-6 text-center bg-white/5 border border-white/15 rounded-3xl">
                      <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mb-4">
                        <ImageOff className="w-8 h-8 text-white/60" />
                      </div>
                      <p className="text-white font-black text-lg mb-2">Belum ada program</p>
                      <p className="text-white/70 text-sm">Program untuk jenis ini belum tersedia. Silakan cek kembali nanti.</p>
                    </div>
                  ) : (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {visiblePrograms.map((program, i) => (
                        <ProgramCard key={program.id} program={program} index={i} />
                      ))}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
