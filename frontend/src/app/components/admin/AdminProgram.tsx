// src/app/components/admin/AdminProgram.tsx
import { useState, useEffect, useRef } from 'react'
import {
  programApi,
  categoryApi,
  hasPermission,
  type AdminUser,
  type Program,
  type Category,
  type ProgramSchedule,
} from '../../lib/api'
import { useSettings } from '../../hooks/useSettings'
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  X,
  Check,
  BookOpen,
  RefreshCw,
  Image as ImageIcon,
  Camera,
  Zap,
  GraduationCap,
  Calendar,
  Clock,
} from 'lucide-react'

type ScheduleFormRow = {
  schedule_date: string
  start_time: string
  end_time: string
  legacy_day: string
  legacy_time: string
  note: string
}

const emptySchedule = (): ScheduleFormRow => ({
  schedule_date: '',
  start_time: '',
  end_time: '',
  legacy_day: '',
  legacy_time: '',
  note: '',
})

const toFormSchedule = (s: ProgramSchedule): ScheduleFormRow => ({
  schedule_date: s.schedule_date ? s.schedule_date.slice(0, 10) : '',
  start_time: s.start_time ? s.start_time.slice(0, 5) : '',
  end_time: s.end_time ? s.end_time.slice(0, 5) : '',
  legacy_day: s.schedule_date ? '' : s.day || '',
  legacy_time: s.start_time ? '' : s.time || '',
  note: s.note ?? '',
})

type ProgramTypeKey = 'intensif' | 'short_course' | 'reguler'

const DEFAULT_TYPE_PHOTOS: Record<ProgramTypeKey, string> = {
  intensif: '/program-intensif.png',
  short_course: '/program-bimbel.png',
  reguler: '/program-reguler.png',
}

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
])
const MAX_IMAGE_BYTES = 4 * 1024 * 1024

export function AdminProgram({ user }: { user?: AdminUser | null }) {
  const { settings, refresh: refreshSettings } = useSettings()
  const canEditTypePhoto = hasPermission(user ?? null, 'program')
  const [typePhotoOverrides, setTypePhotoOverrides] = useState<Partial<Record<ProgramTypeKey, string>>>({})
  const [typePhotoErrors, setTypePhotoErrors] = useState<Partial<Record<ProgramTypeKey, boolean>>>({})
  const [uploadingTypePhoto, setUploadingTypePhoto] = useState<ProgramTypeKey | null>(null)
  const typePhotoInputRefs = useRef<Partial<Record<ProgramTypeKey, HTMLInputElement | null>>>({})

  const programTypes: {
    key: ProgramTypeKey
    label: string
    desc: string
    photo: string
    fallbackPhoto: string
    icon: typeof Zap
    isAccent: boolean
  }[] = [
    {
      key: 'intensif',
      label: settings.program_type_intensif_title || 'Program Intensif',
      desc:
        settings.program_type_intensif_desc ||
        'Program pembelajaran intensif dengan jadwal padat dan materi mendalam.',
      photo:
        typePhotoOverrides.intensif ||
        settings.program_type_intensif_image ||
        DEFAULT_TYPE_PHOTOS.intensif,
      fallbackPhoto: DEFAULT_TYPE_PHOTOS.intensif,
      icon: Zap,
      isAccent: true,
    },
    {
      key: 'short_course',
      label: settings.program_type_short_course_title || 'Short Course',
      desc:
        settings.program_type_short_course_desc ||
        'Kelas singkat yang fokus pada praktik kreatif dan hasil karya nyata.',
      photo:
        typePhotoOverrides.short_course ||
        settings.program_type_short_course_image ||
        DEFAULT_TYPE_PHOTOS.short_course,
      fallbackPhoto: DEFAULT_TYPE_PHOTOS.short_course,
      icon: GraduationCap,
      isAccent: false,
    },
    {
      key: 'reguler',
      label: settings.program_type_reguler_title || 'Program Reguler',
      desc:
        settings.program_type_reguler_desc ||
        'Program pembelajaran rutin dengan jadwal fleksibel dan biaya terjangkau.',
      photo:
        typePhotoOverrides.reguler ||
        settings.program_type_reguler_image ||
        DEFAULT_TYPE_PHOTOS.reguler,
      fallbackPhoto: DEFAULT_TYPE_PHOTOS.reguler,
      icon: Calendar,
      isAccent: false,
    },
  ]

  const handleTypePhotoChange = async (type: ProgramTypeKey, file: File | undefined) => {
    if (!file || !canEditTypePhoto) return

    if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
      showToast('err', 'Format file tidak didukung. Gunakan: JPG, PNG, WebP, atau GIF.')
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      showToast('err', 'Ukuran file terlalu besar. Maksimal 4MB.')
      return
    }

    setUploadingTypePhoto(type)
    try {
      const fd = new FormData()
      fd.append('image', file)
      const res = await programApi.updateTypeImage(type, fd)
      const newUrl = res.data.image_url
      setTypePhotoOverrides((prev) => ({ ...prev, [type]: newUrl }))
      setTypePhotoErrors((prev) => ({ ...prev, [type]: false }))
      refreshSettings()
      showToast('ok', 'Foto kartu jenis program berhasil diperbarui!')
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Gagal mengganti foto jenis program.')
    } finally {
      setUploadingTypePhoto(null)
    }
  }

  const getProgramTypeLabel = (type: string) =>
    programTypes.find((pt) => pt.key === type)?.label ?? 'Program Reguler'

  const [programs, setPrograms] = useState<Program[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Program | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<Program | null>(null)
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null)
  const [loadError, setLoadError] = useState('')
  const [formError, setFormError] = useState('')

  const [form, setForm] = useState({
    title: '',
    description: '',
    duration: '',
    price: '0',
    status: 'aktif',
    category_id: '',
    program_type: 'reguler',
  })
  const [schedules, setSchedules] = useState<ScheduleFormRow[]>([emptySchedule()])
  const [imgFile, setImgFile] = useState<File | null>(null)
  const [imgPreview, setImgPreview] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const showToast = (type: 'ok' | 'err', msg: string) => {
    setToast({ type, msg })
    setTimeout(() => setToast(null), 3500)
  }

  const load = async () => {
    setLoading(true)
    setLoadError('')
    try {
      const [progs, cats] = await Promise.all([
        programApi.getAll({ search: search || undefined }),
        categoryApi.getAll(),
      ])
      setPrograms(progs)
      setCategories(cats)
    } catch (e: unknown) {
      setLoadError(e instanceof Error ? e.message : 'Gagal memuat data program.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const t = window.setTimeout(() => { load() }, search ? 300 : 0)
    return () => window.clearTimeout(t)
  }, [search])

  const openAdd = (programType = 'reguler') => {
    setEditing(null)
    setForm({
      title: '',
      description: '',
      duration: '',
      price: '0',
      status: 'aktif',
      category_id: '',
      program_type: programType,
    })
    setSchedules([emptySchedule()])
    setImgFile(null)
    setImgPreview(null)
    setFormError('')
    setShowForm(true)
  }

  const openEdit = (p: Program) => {
    setEditing(p)
    setForm({
      title: p.title,
      description: p.description,
      duration: p.duration ?? '',
      price: String(p.price),
      status: p.status,
      category_id: p.category_id ? String(p.category_id) : '',
      program_type: p.program_type ?? 'reguler',
    })
    setSchedules(
      p.schedules?.length ? p.schedules.map(toFormSchedule) : [emptySchedule()]
    )
    setImgFile(null)
    setImgPreview(p.image_url)
    setFormError('')
    setShowForm(true)
  }

  const updateSchedule = (index: number, key: keyof ScheduleFormRow, value: string) => {
    setSchedules((rows) =>
      rows.map((row, i) => (i === index ? { ...row, [key]: value } : row))
    )
  }

  const addSchedule = () => setSchedules((rows) => [...rows, emptySchedule()])

  const removeSchedule = (index: number) => {
    setSchedules((rows) =>
      rows.length === 1 ? [emptySchedule()] : rows.filter((_, i) => i !== index)
    )
  }

  const handleSave = async () => {
    if (!form.title.trim()) { setFormError('Judul program wajib diisi.'); return }
    if (!form.description.trim()) { setFormError('Deskripsi wajib diisi.'); return }

    const filledSchedules = schedules
      .map((item, index) => ({
        schedule_date: item.schedule_date.trim(),
        start_time: item.start_time.trim(),
        end_time: item.end_time.trim(),
        day: item.schedule_date ? '' : item.legacy_day.trim(),
        time: item.start_time && item.end_time ? '' : item.legacy_time.trim(),
        note: item.note.trim(),
        sort_order: index,
      }))
      .filter(
        (item) =>
          item.schedule_date ||
          item.start_time ||
          item.end_time ||
          item.day ||
          item.time ||
          item.note
      )

    for (const item of filledSchedules) {
      if (!item.schedule_date && !item.day) {
        setFormError('Setiap jadwal yang diisi wajib punya tanggal.')
        return
      }
      if ((!item.start_time || !item.end_time) && !item.time) {
        setFormError('Setiap jadwal yang diisi wajib punya jam mulai dan jam selesai.')
        return
      }
      if (item.start_time && item.end_time && item.end_time <= item.start_time) {
        setFormError('Jam selesai harus lebih besar dari jam mulai.')
        return
      }
    }

    setSaving(true)
    setFormError('')
    try {
      const fd = new FormData()
      fd.append('title', form.title)
      fd.append('description', form.description)
      if (form.duration) fd.append('duration', form.duration)
      fd.append('price', form.price || '0')
      fd.append('program_type', form.program_type)
      fd.append('status', form.status)
      if (form.category_id) fd.append('category_id', form.category_id)
      fd.append('schedules', JSON.stringify(filledSchedules))
      if (imgFile) fd.append('image', imgFile)

      if (editing) {
        await programApi.update(editing.id, fd)
        showToast('ok', 'Program berhasil diperbarui!')
      } else {
        await programApi.create(fd)
        showToast('ok', 'Program berhasil ditambahkan!')
      }
      setShowForm(false)
      load()
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Gagal menyimpan')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteConfirm) return
    try {
      await programApi.remove(deleteConfirm.id)
      setDeleteConfirm(null)
      showToast('ok', 'Program berhasil dihapus!')
      load()
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Gagal menghapus')
    }
  }

  const filtered = programs.filter(
    (p) =>
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      (p.description ?? '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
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
          <button type="button" onClick={load} className="inline-flex items-center gap-1.5 bg-[#0A1F44] text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-[#13326B] transition-colors">
            <RefreshCw className="w-3.5 h-3.5" /> Coba Lagi
          </button>
        </div>
      )}

      {/* 3 Kartu Jenis Program — PUTIH awal, NAVY saat hover + pratinjau & ganti foto */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        {programTypes.map((pt) => {
          const Icon = pt.icon
          const count = programs.filter((p) => p.program_type === pt.key).length
          const isUploading = uploadingTypePhoto === pt.key
          const imgSrc = typePhotoErrors[pt.key] ? pt.fallbackPhoto : pt.photo
          return (
            <div
              key={pt.key}
              className="aora-card rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="relative h-40 w-full overflow-hidden bg-[#0A1F44]/5 shrink-0">
                <img
                  src={imgSrc}
                  alt={`Foto ${pt.label}`}
                  onError={() =>
                    setTypePhotoErrors((prev) =>
                      prev[pt.key] ? prev : { ...prev, [pt.key]: true }
                    )
                  }
                  className="w-full h-full object-cover"
                />
                <div
                  className={`${pt.isAccent ? 'aora-card-icon-red' : 'aora-card-icon'} absolute top-3 left-3 w-10 h-10 rounded-xl flex items-center justify-center shadow-lg`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span
                  className="absolute top-3 right-3 bg-white/95 text-[#0A1F44] text-[11px] px-3 py-1 rounded-full uppercase tracking-wider shadow-sm"
                  style={{ fontWeight: 800 }}
                >
                  {count} program
                </span>

                {canEditTypePhoto && (
                  <>
                    <input
                      ref={(el) => {
                        typePhotoInputRefs.current[pt.key] = el
                      }}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      aria-label={`Upload foto baru untuk ${pt.label}`}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        e.target.value = ''
                        handleTypePhotoChange(pt.key, file)
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploadingTypePhoto !== null}
                      onClick={() => typePhotoInputRefs.current[pt.key]?.click()}
                      aria-label={`Ganti foto ${pt.label}`}
                      className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-white/95 hover:bg-[#E63946] text-[#0A1F44] hover:text-white disabled:opacity-70 px-3 py-1.5 rounded-xl text-xs shadow-lg transition-colors"
                      style={{ fontWeight: 800 }}
                    >
                      {isUploading ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Camera className="w-3.5 h-3.5" />
                      )}
                      <span>{isUploading ? 'Mengupload...' : 'Ganti Foto'}</span>
                    </button>
                  </>
                )}

                {isUploading && (
                  <div className="absolute inset-0 bg-[#0A1F44]/45 backdrop-blur-[1px] flex items-center justify-center pointer-events-none">
                    <span className="inline-flex items-center gap-2 bg-white text-[#0A1F44] px-3.5 py-2 rounded-xl text-xs font-bold shadow-lg">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Mengupload foto...
                    </span>
                  </div>
                )}
              </div>

              <div className="p-6 flex flex-col flex-1">
                <h2
                  className="aora-card-title mb-2"
                  style={{ fontWeight: 900, fontSize: 21, letterSpacing: '-0.02em', lineHeight: 1.2 }}
                >
                  {pt.label}
                </h2>

                <p className="aora-card-muted text-sm leading-relaxed flex-1">
                  {pt.desc}
                </p>

                {canEditTypePhoto && (
                  <p className="aora-card-muted text-[11px] mt-3">
                    JPG, PNG, WebP, GIF · maks 4 MB (disimpan ke Supabase Storage)
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => openAdd(pt.key)}
                  className="aora-card-btn-soft mt-4 inline-flex items-center gap-2 border px-4 py-2.5 rounded-xl text-xs w-fit"
                  style={{ fontWeight: 800 }}
                >
                  <Plus className="w-4 h-4" />
                  Tambah {pt.label.replace(/^Program\s+/i, '')}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-2xl p-4 border border-[#0A1F44]/10 flex items-center gap-3 mb-5 flex-wrap">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#0A1F44]/40" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari program..."
            className="w-full bg-[#F4F6FA] pl-10 pr-4 py-3 rounded-xl outline-none focus:ring-2 ring-[#E63946]/30 text-sm text-[#0A1F44]"
          />
        </div>
        <button
          type="button"
          onClick={load}
          aria-label="Muat ulang daftar program"
          className="w-11 h-11 rounded-xl bg-[#F4F6FA] flex items-center justify-center text-[#0A1F44]/65 hover:bg-[#0A1F44] hover:text-white transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => openAdd()}
          className="inline-flex items-center gap-2 bg-[#E63946] hover:bg-[#c42d3a] text-white px-5 py-3 rounded-xl transition-colors text-sm"
          style={{ fontWeight: 800 }}
        >
          <Plus className="w-4 h-4" /> Tambah Program
        </button>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto" role="dialog" aria-modal="true">
          <div className="bg-white rounded-3xl w-full max-w-3xl my-4 shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-[#0A1F44]/10 flex items-center justify-between">
              <h2 style={{ fontWeight: 900, fontSize: 20, color: '#0A1F44' }}>
                {editing ? 'Edit Program' : 'Tambah Program Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Tutup form program"
                className="w-9 h-9 rounded-xl bg-[#F4F6FA] flex items-center justify-center hover:bg-[#0A1F44]/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[72vh] overflow-y-auto">
              {formError && (
                <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
                  {formError}
                </div>
              )}

              <div>
                <label className="text-[#0A1F44]/65 text-xs uppercase tracking-widest block mb-2" style={{ fontWeight: 800 }}>
                  Foto Program
                </label>
                <div
                  onClick={() => fileRef.current?.click()}
                  className="border-2 border-dashed border-[#0A1F44]/20 rounded-2xl h-44 flex items-center justify-center cursor-pointer hover:border-[#E63946]/60 overflow-hidden relative group"
                >
                  {imgPreview ? (
                    <>
                      <img src={imgPreview} className="w-full h-full object-cover" alt="" />
                      <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <p className="text-white text-sm font-bold">Ganti Foto</p>
                      </div>
                    </>
                  ) : (
                    <div className="text-center text-[#0A1F44]/45">
                      <ImageIcon className="w-8 h-8 mx-auto mb-2" />
                      <p className="text-sm">Klik untuk pilih foto</p>
                      <p className="text-xs mt-1">JPG, PNG, WebP, GIF – maks 4MB</p>
                    </div>
                  )}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) {
                      setImgFile(f)
                      setImgPreview(URL.createObjectURL(f))
                    }
                  }}
                />
              </div>

              <Field
                label="Judul Program *"
                value={form.title}
                onChange={(v) => setForm((f) => ({ ...f, title: v }))}
                placeholder="Pelatihan Batik Modern"
              />

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[#0A1F44]/65 text-xs uppercase tracking-widest block mb-1.5" style={{ fontWeight: 800 }}>
                    Jenis Program *
                  </label>
                  <select
                    value={form.program_type}
                    onChange={(e) => setForm((f) => ({ ...f, program_type: e.target.value }))}
                    className="w-full bg-[#F4F6FA] px-4 py-3 rounded-xl outline-none text-sm text-[#0A1F44]"
                  >
                    {programTypes.map((pt) => (
                      <option key={pt.key} value={pt.key}>{pt.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[#0A1F44]/65 text-xs uppercase tracking-widest block mb-1.5" style={{ fontWeight: 800 }}>
                    Status Tampil
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                    className="w-full bg-[#F4F6FA] px-4 py-3 rounded-xl outline-none text-sm text-[#0A1F44]"
                  >
                    <option value="aktif">Aktif (tampil di web)</option>
                    <option value="tidak_aktif">Tidak Aktif (disembunyikan)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[#0A1F44]/65 text-xs uppercase tracking-widest block mb-1.5" style={{ fontWeight: 800 }}>
                  Deskripsi *
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  rows={4}
                  placeholder="Jelaskan materi dan kegiatan program..."
                  className="w-full bg-[#F4F6FA] px-4 py-3 rounded-xl outline-none focus:ring-2 ring-[#E63946]/30 resize-none text-sm text-[#0A1F44]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="Durasi"
                  value={form.duration}
                  onChange={(v) => setForm((f) => ({ ...f, duration: v }))}
                  placeholder="3 Bulan"
                />
                <div>
                  <label className="text-[#0A1F44]/65 text-xs uppercase tracking-widest block mb-1.5" style={{ fontWeight: 800 }}>
                    Kategori
                  </label>
                  <select
                    value={form.category_id}
                    onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
                    className="w-full bg-[#F4F6FA] px-4 py-3 rounded-xl outline-none text-sm text-[#0A1F44]"
                  >
                    <option value="">-- Tanpa Kategori --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Jadwal Program (date & time pickers!) */}
              <div className="rounded-2xl border border-[#0A1F44]/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <p className="text-[#0A1F44] text-sm" style={{ fontWeight: 900 }}>
                      Jadwal Program
                    </p>
                    <p className="text-[#0A1F44]/55 text-xs mt-0.5">
                      Pilih tanggal, jam mulai, dan jam selesai. Di website tampil rapi dalam format Indonesia (contoh: <em>HH.MM–HH.MM</em>).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addSchedule}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0A1F44] hover:bg-[#13326B] text-white text-xs transition-colors"
                    style={{ fontWeight: 800 }}
                  >
                    <Plus className="w-4 h-4" /> Tambah Jadwal
                  </button>
                </div>

                <div className="space-y-3">
                  {schedules.map((schedule, index) => (
                    <div
                      key={index}
                      className="rounded-xl bg-[#F4F6FA]/70 border border-[#0A1F44]/10 p-3 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="text-[#0A1F44]/65 text-[11px] uppercase tracking-wider block mb-1" style={{ fontWeight: 800 }}>
                            <Calendar className="w-3 h-3 inline mr-1 -mt-0.5" />
                            Tanggal
                          </label>
                          <input
                            type="date"
                            value={schedule.schedule_date}
                            onChange={(e) => updateSchedule(index, 'schedule_date', e.target.value)}
                            className="w-full bg-white px-3 py-2.5 rounded-xl border border-[#0A1F44]/10 outline-none focus:border-[#E63946] text-sm text-[#0A1F44]"
                          />
                          {!schedule.schedule_date && schedule.legacy_day && (
                            <p className="text-[11px] text-[#0A1F44]/55 mt-1">
                              Teks lama dipertahankan: <strong>{schedule.legacy_day}</strong>
                            </p>
                          )}
                        </div>
                        <div>
                          <label className="text-[#0A1F44]/65 text-[11px] uppercase tracking-wider block mb-1" style={{ fontWeight: 800 }}>
                            <Clock className="w-3 h-3 inline mr-1 -mt-0.5" />
                            Jam Mulai
                          </label>
                          <input
                            type="time"
                            value={schedule.start_time}
                            onChange={(e) => updateSchedule(index, 'start_time', e.target.value)}
                            className="w-full bg-white px-3 py-2.5 rounded-xl border border-[#0A1F44]/10 outline-none focus:border-[#E63946] text-sm text-[#0A1F44]"
                          />
                        </div>
                        <div>
                          <label className="text-[#0A1F44]/65 text-[11px] uppercase tracking-wider block mb-1" style={{ fontWeight: 800 }}>
                            <Clock className="w-3 h-3 inline mr-1 -mt-0.5" />
                            Jam Selesai
                          </label>
                          <input
                            type="time"
                            value={schedule.end_time}
                            onChange={(e) => updateSchedule(index, 'end_time', e.target.value)}
                            className="w-full bg-white px-3 py-2.5 rounded-xl border border-[#0A1F44]/10 outline-none focus:border-[#E63946] text-sm text-[#0A1F44]"
                          />
                        </div>
                      </div>

                      <div className="flex items-end gap-2">
                        <div className="flex-1">
                          <label className="text-[#0A1F44]/65 text-[11px] uppercase tracking-wider block mb-1" style={{ fontWeight: 800 }}>
                            Catatan (opsional)
                          </label>
                          <input
                            type="text"
                            value={schedule.note}
                            onChange={(e) => updateSchedule(index, 'note', e.target.value)}
                            placeholder="Kelas pagi / online"
                            className="w-full bg-white px-3 py-2.5 rounded-xl border border-[#0A1F44]/10 outline-none focus:border-[#E63946] text-sm text-[#0A1F44]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeSchedule(index)}
                          className="h-10 w-10 rounded-xl bg-[#E63946]/10 text-[#E63946] flex items-center justify-center hover:bg-[#E63946] hover:text-white transition-colors shrink-0"
                          aria-label="Hapus baris jadwal"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-[#0A1F44]/10 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-5 py-3 rounded-xl text-[#0A1F44]/65 hover:bg-[#F4F6FA] text-sm"
                style={{ fontWeight: 700 }}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="bg-[#E63946] hover:bg-[#c42d3a] disabled:opacity-60 text-white px-7 py-3 rounded-xl text-sm flex items-center gap-2 transition-colors"
                style={{ fontWeight: 800 }}
              >
                {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambah Program'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-8 h-8 text-[#E63946]" />
            </div>
            <h3 style={{ fontWeight: 900, fontSize: 20, color: '#0A1F44' }} className="mb-2">Hapus Program?</h3>
            <p className="text-[#0A1F44]/60 text-sm mb-1">Anda akan menghapus:</p>
            <p className="text-[#0A1F44] text-sm mb-6" style={{ fontWeight: 800 }}>"{deleteConfirm.title}"</p>
            <div className="flex gap-3 justify-center">
              <button type="button" onClick={() => setDeleteConfirm(null)} className="px-6 py-3 rounded-xl border border-[#0A1F44]/15 text-[#0A1F44] text-sm" style={{ fontWeight: 700 }}>Batal</button>
              <button type="button" onClick={handleDelete} className="bg-[#E63946] hover:bg-[#c42d3a] text-white px-6 py-3 rounded-xl text-sm" style={{ fontWeight: 800 }}>Ya, Hapus</button>
            </div>
          </div>
        </div>
      )}

      {/* Program Table */}
      <div className="bg-white rounded-2xl overflow-x-auto border border-[#0A1F44]/10">
        <div className="px-6 py-4 border-b border-[#0A1F44]/10 flex items-center justify-between">
          <p className="text-[#0A1F44] text-sm" style={{ fontWeight: 800 }}>
            Semua Program <span className="text-[#0A1F44]/45 font-normal">({filtered.length} program)</span>
          </p>
        </div>
        {loading ? (
          <div className="py-16 text-center text-[#0A1F44]/45">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
            <p className="text-sm">Memuat data...</p>
          </div>
        ) : (
          <table className="w-full min-w-[920px]">
            <thead className="bg-[#0A1F44] text-white">
              <tr>
                {['No', 'Program', 'Jenis', 'Status', 'Durasi', 'Jadwal', 'Aksi'].map((h, i) => (
                  <th
                    key={i}
                    className={`px-5 py-4 text-xs uppercase tracking-widest ${i === 6 ? 'text-right' : 'text-left'}`}
                    style={{ fontWeight: 800 }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((p, idx) => (
                <tr key={p.id} className="border-t border-[#0A1F44]/8 hover:bg-[#F4F6FA] transition-colors">
                  <td className="px-5 py-4 text-[#0A1F44]/50 text-sm tabular-nums" style={{ fontWeight: 700 }}>
                    {String(idx + 1).padStart(2, '0')}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      {p.image_url ? (
                        <img src={p.image_url} className="w-10 h-10 rounded-xl object-cover shrink-0" alt="" />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-[#0A1F44]/5 flex items-center justify-center shrink-0">
                          <BookOpen className="w-4 h-4 text-[#0A1F44]/30" />
                        </div>
                      )}
                      <div>
                        <p className="text-[#0A1F44] text-sm" style={{ fontWeight: 800 }}>{p.title}</p>
                        {p.description && <p className="text-[#0A1F44]/50 text-xs mt-0.5 line-clamp-1">{p.description}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-[#0A1F44]/70 text-sm">{getProgramTypeLabel(p.program_type)}</td>
                  <td className="px-5 py-4">
                    <span
                      className={`text-[11px] px-2.5 py-1 rounded-full ${
                        p.status === 'aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'
                      }`}
                      style={{ fontWeight: 800 }}
                    >
                      {p.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-[#0A1F44]/70 text-sm">{p.duration ?? '—'}</td>
                  <td className="px-5 py-4 text-[#0A1F44]/70 text-sm">
                    {p.schedules?.length ? (
                      <div className="space-y-1">
                        {p.schedules.slice(0, 2).map((schedule, scheduleIndex) => (
                          <p key={schedule.id ?? scheduleIndex} className="whitespace-nowrap">
                            {schedule.day} • {schedule.time}
                          </p>
                        ))}
                        {p.schedules.length > 2 && (
                          <p className="text-[#0A1F44]/45 text-xs">+{p.schedules.length - 2} jadwal lain</p>
                        )}
                      </div>
                    ) : (
                      'Belum ada'
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        aria-label={`Edit ${p.title}`}
                        className="w-9 h-9 rounded-lg bg-[#0A1F44]/6 hover:bg-[#0A1F44] hover:text-white text-[#0A1F44] flex items-center justify-center transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteConfirm(p)}
                        aria-label={`Hapus ${p.title}`}
                        className="w-9 h-9 rounded-lg bg-[#E63946]/10 hover:bg-[#E63946] hover:text-white text-[#E63946] flex items-center justify-center transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-16 text-[#0A1F44]/45 text-sm">
                    <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-25" />
                    Belum ada program. Klik "Tambah Program" untuk memulai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
}) {
  return (
    <div>
      <label className="text-[#0A1F44]/65 text-xs uppercase tracking-widest block mb-1.5" style={{ fontWeight: 800 }}>
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-[#F4F6FA] px-4 py-3 rounded-xl outline-none focus:ring-2 ring-[#E63946]/30 text-sm text-[#0A1F44]"
      />
    </div>
  )
}
