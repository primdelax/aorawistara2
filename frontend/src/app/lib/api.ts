// src/app/lib/api.ts
// Semua request ke backend lewat file ini (dengan token auth otomatis)

const BASE = '/api'

export type PermissionKey =
  | 'all_access'
  | 'program'
  | 'galeri'
  | 'foto_homepage'
  | 'program_unggulan'
  | 'testimoni'
  | 'pengaturan'

export const MENU_PERMISSION_LIST: { key: Exclude<PermissionKey, 'all_access'>; label: string; desc: string }[] = [
  { key: 'program',          label: 'Program',          desc: 'Tambah, ubah, dan hapus program & jadwal' },
  { key: 'galeri',           label: 'Galeri',           desc: 'Upload, ubah, dan hapus foto galeri' },
  { key: 'foto_homepage',    label: 'Foto Homepage',    desc: 'Kelola foto slideshow Beranda' },
  { key: 'program_unggulan', label: 'Program Unggulan', desc: 'Kelola kartu program unggulan Beranda' },
  { key: 'testimoni',        label: 'Testimoni',        desc: 'Kelola testimoni alumni Beranda' },
  { key: 'pengaturan',       label: 'Pengaturan',       desc: 'Ubah judul, deskripsi, kontak, & tautan web' },
]

export const PERMISSION_LABELS: Record<PermissionKey, string> = {
  all_access: 'Full Access',
  program: 'Program',
  galeri: 'Galeri',
  foto_homepage: 'Foto Homepage',
  program_unggulan: 'Program Unggulan',
  testimoni: 'Testimoni',
  pengaturan: 'Pengaturan',
}

export interface AdminUser {
  id: number
  name: string
  username: string
  role: string
  is_active?: boolean
  permissions: PermissionKey[]
  created_at?: string
}

export const isFullAccess = (user?: AdminUser | null): boolean =>
  Boolean(user?.permissions?.includes('all_access'))

export const hasPermission = (user: AdminUser | null | undefined, perm: PermissionKey): boolean => {
  if (!user || !Array.isArray(user.permissions)) return false
  if (user.permissions.includes('all_access')) return true
  if (perm === 'all_access') return false
  return user.permissions.includes(perm)
}

export const formatAccessLabel = (permissions?: PermissionKey[]): string => {
  if (!permissions || permissions.length === 0) return 'Tanpa Akses'
  if (permissions.includes('all_access')) return 'Full Access'
  return permissions.map((p) => PERMISSION_LABELS[p] ?? p).join(', ')
}

export function getToken(): string | null {
  return localStorage.getItem('aora_token')
}
export function setToken(t: string) { localStorage.setItem('aora_token', t) }
export function removeToken() {
  localStorage.removeItem('aora_token')
  localStorage.removeItem('aora_user')
}
export function getStoredUser(): AdminUser | null {
  const s = localStorage.getItem('aora_user')
  if (!s) return null
  try {
    return JSON.parse(s)
  } catch {
    return null
  }
}
export function setStoredUser(u: AdminUser) {
  localStorage.setItem('aora_user', JSON.stringify(u))
}

export class ApiError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(
  method: string,
  path: string,
  body?: object | FormData,
  isFormData = false
): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {}
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (!isFormData) headers['Content-Type'] = 'application/json'

  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: isFormData
        ? (body as FormData)
        : body
        ? JSON.stringify(body)
        : undefined,
    })
  } catch {
    throw new ApiError('Koneksi ke backend gagal. Pastikan server backend sudah berjalan.')
  }

  const contentType = res.headers.get('content-type')
  let json: any = null

  if (contentType && contentType.includes('application/json')) {
    try {
      json = await res.json()
    } catch {
      throw new ApiError('Respons dari server tidak valid (format JSON rusak).', res.status)
    }
  } else {
    const text = await res.text().catch(() => '')
    if (!res.ok) {
      if (
        (res.status === 502 || res.status === 503 || res.status === 504) &&
        (!text || /bad gateway|gateway timeout|service unavailable/i.test(text))
      ) {
        throw new ApiError(
          import.meta.env.DEV
            ? `Koneksi ke server backend gagal (${res.status}). Pastikan backend sudah berjalan di port 5000 lalu klik Coba Lagi.`
            : `Server sedang tidak dapat dijangkau (${res.status}). Silakan tunggu sebentar lalu coba lagi.`,
          res.status
        )
      }
      throw new ApiError(`Server error (${res.status}): ${text || res.statusText || 'Gagal memproses request'}`, res.status)
    }
    try {
      json = text ? JSON.parse(text) : {}
    } catch {
      json = {}
    }
  }

  if (!res.ok) {
    if (res.status === 429 && method.toUpperCase() === 'GET') {
      throw new ApiError(
        'Permintaan sedang padat. Silakan tunggu beberapa detik lalu muat ulang.',
        429
      )
    }
    // Tampilkan pesan validasi rinci bila backend mengembalikan errors map
    if (json?.errors && typeof json.errors === 'object') {
      const firstErr = Object.values(json.errors).flat()[0]
      if (typeof firstErr === 'string' && firstErr.trim()) {
        throw new ApiError(firstErr, res.status)
      }
    }
    throw new ApiError(json?.message || 'Permintaan gagal', res.status)
  }
  return json
}

// ─── Auth ────────────────────────────────────────────────────
export const authApi = {
  async login(username: string, password: string) {
    const data = await request<{ data: { token: string; user: AdminUser } }>(
      'POST',
      '/auth/login',
      { username, password }
    )
    setToken(data.data.token)
    setStoredUser(data.data.user)
    return data.data
  },
  async me() {
    const data = await request<{ data: AdminUser }>('GET', '/auth/me')
    setStoredUser(data.data)
    return data.data
  },
  async logout() {
    try { await request('POST', '/auth/logout') } catch { /* ignore */ }
    removeToken()
  },
  getUser: getStoredUser,
  isLoggedIn: () => !!getToken(),
}

// ─── Dashboard & Manajemen Akun ──────────────────────────────
export interface DashboardStats {
  programs: { total: number; active: number; inactive: number }
  galleries: { total: number }
  users?: { total: number; active: number }
  accounts?: AdminUser[]
}

export const dashboardApi = {
  async getStats() {
    const res = await request<{ data: DashboardStats }>('GET', '/dashboard/stats')
    return res.data
  },
  async getUsers() {
    const res = await request<{ data: AdminUser[] }>('GET', '/dashboard/users')
    return res.data
  },
  async createUser(payload: { username: string; name?: string; password: string; permissions: PermissionKey[] }) {
    const res = await request<{ data: AdminUser; message: string }>('POST', '/dashboard/users', payload)
    return res
  },
  async updateUser(id: number, payload: { username?: string; name?: string; password?: string; permissions?: PermissionKey[]; is_active?: boolean }) {
    const res = await request<{ data: AdminUser; message: string }>('PUT', `/dashboard/users/${id}`, payload)
    return res
  },
  async deleteUser(id: number) {
    return request<{ message: string }>('DELETE', `/dashboard/users/${id}`)
  },
}

// ─── Programs ───────────────────────────────────────────────
export interface Program {
  id: number
  title: string
  slug: string
  description: string
  duration: string | null
  price: number
  image_url: string | null
  program_type: 'intensif' | 'short_course' | 'reguler'
  status: 'aktif' | 'tidak_aktif'
  category_id: number | null
  category_name: string | null
  created_at: string
  schedules: ProgramSchedule[]
}

export interface ProgramSchedule {
  id?: number
  schedule_date?: string | null
  start_time?: string | null
  end_time?: string | null
  day: string
  time: string
  note: string | null
  sort_order?: number
}

export const programApi = {
  async getAll(p?: { search?: string; status?: string; program_type?: string }) {
    const q = new URLSearchParams()
    if (p?.search) q.set('search', p.search)
    if (p?.status) q.set('status', p.status)
    if (p?.program_type) q.set('program_type', p.program_type)
    q.set('limit', '100')
    const res = await request<{ data: Program[] }>('GET', `/programs?${q}`)
    return res.data
  },
  async create(fd: FormData) { return request<{ data: Program }>('POST', '/programs', fd, true) },
  async update(id: number, fd: FormData) { return request<{ data: Program }>('PUT', `/programs/${id}`, fd, true) },
  async updateTypeImage(type: 'intensif' | 'short_course' | 'reguler', fd: FormData) {
    return request<{ data: { program_type: string; setting_key: string; image_url: string }; message: string }>(
      'PUT',
      `/programs/types/${type}/image`,
      fd,
      true
    )
  },
  async remove(id: number) { return request('DELETE', `/programs/${id}`) },
}

// ─── Gallery ────────────────────────────────────────────────
export interface GalleryItem {
  id: number
  title: string
  image_url: string
  caption: string | null
  category: string | null
  program_title: string | null
  created_at: string
}

export const galleryApi = {
  async getAll(p?: { search?: string }) {
    const q = new URLSearchParams()
    if (p?.search) q.set('search', p.search)
    q.set('limit', '100')
    const res = await request<{ data: GalleryItem[] }>('GET', `/galleries?${q}`)
    return res.data
  },
  async create(fd: FormData) { return request<{ data: GalleryItem }>('POST', '/galleries', fd, true) },
  async update(id: number, fd: FormData) { return request<{ data: GalleryItem }>('PUT', `/galleries/${id}`, fd, true) },
  async remove(id: number) { return request('DELETE', `/galleries/${id}`) },
}

// ─── Homepage photos ────────────────────────────────────────
export interface HomepagePhoto {
  id: number
  title: string
  image_path: string
  image_url: string
  status: 'aktif' | 'tidak_aktif'
  sort_order: number
  created_at: string
}

export const homepagePhotoApi = {
  async getAll(p?: { search?: string; status?: string }) {
    const q = new URLSearchParams()
    if (p?.search) q.set('search', p.search)
    if (p?.status) q.set('status', p.status)
    const res = await request<{ data: HomepagePhoto[] }>('GET', `/homepage-photos?${q}`)
    return res.data
  },
  async create(fd: FormData) { return request<{ data: HomepagePhoto }>('POST', '/homepage-photos', fd, true) },
  async update(id: number, fd: FormData) { return request<{ data: HomepagePhoto }>('PUT', `/homepage-photos/${id}`, fd, true) },
  async remove(id: number) { return request('DELETE', `/homepage-photos/${id}`) },
}

// ─── Featured programs ──────────────────────────────────────
export interface FeaturedProgram {
  id: number
  title: string
  description: string
  image_path: string
  image_url: string
  accent: boolean
  status: 'aktif' | 'tidak_aktif'
  sort_order: number
  created_at: string
}

export const featuredProgramApi = {
  async getAll(p?: { search?: string; status?: string }) {
    const q = new URLSearchParams()
    if (p?.search) q.set('search', p.search)
    if (p?.status) q.set('status', p.status)
    const res = await request<{ data: FeaturedProgram[] }>('GET', `/featured-programs?${q}`)
    return res.data
  },
  async create(fd: FormData) { return request<{ data: FeaturedProgram }>('POST', '/featured-programs', fd, true) },
  async update(id: number, fd: FormData) { return request<{ data: FeaturedProgram }>('PUT', `/featured-programs/${id}`, fd, true) },
  async remove(id: number) { return request('DELETE', `/featured-programs/${id}`) },
}

// ─── Testimonials ───────────────────────────────────────────
export interface Testimonial {
  id: number
  alumni_name: string
  profile: string
  comment: string
  image_path: string
  image_url: string
  status: 'aktif' | 'tidak_aktif'
  sort_order: number
  created_at: string
}

export const testimonialApi = {
  async getAll(p?: { search?: string; status?: string }) {
    const q = new URLSearchParams()
    if (p?.search) q.set('search', p.search)
    if (p?.status) q.set('status', p.status)
    const res = await request<{ data: Testimonial[] }>('GET', `/testimonials?${q}`)
    return res.data
  },
  async create(fd: FormData) { return request<{ data: Testimonial }>('POST', '/testimonials', fd, true) },
  async update(id: number, fd: FormData) { return request<{ data: Testimonial }>('PUT', `/testimonials/${id}`, fd, true) },
  async remove(id: number) { return request('DELETE', `/testimonials/${id}`) },
}

// ─── Settings & Editable Public Copy (A5) ───────────────────
export interface SiteSettings {
  site_name: string
  tagline: string
  address: string
  phone: string
  email: string
  instagram: string
  facebook: string
  youtube: string
  tiktok: string
  maps_url: string
  operational_hours: string
  logo_url: string | null
  about_text: string

  // Beranda
  home_hero_eyebrow: string
  home_about_badge: string
  home_about_title: string
  home_about_subtext: string
  home_featured_badge: string
  home_featured_title: string
  home_testi_badge: string
  home_testi_title: string
  home_cta_title: string
  home_cta_desc: string

  // Profil
  profil_hero_title: string
  profil_hero_desc: string
  profil_about_badge: string
  profil_about_title: string
  profil_visimisi_badge: string
  profil_visimisi_title: string
  profil_visi_text: string
  profil_why_badge: string
  profil_why_title: string

  // Program
  program_hero_badge: string
  program_hero_title: string
  program_hero_desc: string
  program_types_badge: string
  program_types_title: string
  program_types_desc: string
  program_type_intensif_title: string
  program_type_intensif_desc: string
  program_type_intensif_image: string
  program_type_short_course_title: string
  program_type_short_course_desc: string
  program_type_short_course_image: string
  program_type_reguler_title: string
  program_type_reguler_desc: string
  program_type_reguler_image: string

  // Galeri
  galeri_hero_badge: string
  galeri_hero_title: string
  galeri_hero_desc: string
  galeri_cat_heading: string

  // Kontak
  kontak_hero_badge: string
  kontak_hero_title: string
  kontak_hero_desc: string
  kontak_cta_title: string
  kontak_cta_desc: string
}

export const settingsApi = {
  async get(): Promise<SiteSettings> {
    const res = await request<{ data: SiteSettings }>('GET', '/settings')
    return res.data
  },
  async update(data: Partial<SiteSettings>) {
    return request<{ data: SiteSettings }>('PUT', '/settings', data)
  },
}

// ─── Categories ─────────────────────────────────────────────
export interface Category { id: number; name: string; slug: string }

export const categoryApi = {
  async getAll() {
    const res = await request<{ data: Category[] }>('GET', '/categories')
    return res.data
  },
}
