// src/app/lib/router.ts
// Lightweight History API router so every public page, gallery detail,
// program type filter, admin login, and admin menu has its own URL
// that survives browser refresh and supports Back/Forward navigation.

export type PageKey = 'home' | 'profil' | 'program' | 'galeri' | 'kontak' | 'admin'

export type AdminMenuKey =
  | 'dashboard'
  | 'program'
  | 'foto_homepage'
  | 'program_unggulan'
  | 'testimoni'
  | 'galeri'
  | 'pengaturan'

const ADMIN_MENU_SLUGS: Record<AdminMenuKey, string> = {
  dashboard: 'dashboard',
  program: 'program',
  foto_homepage: 'foto-homepage',
  program_unggulan: 'program-unggulan',
  testimoni: 'testimoni',
  galeri: 'galeri',
  pengaturan: 'pengaturan',
}

const SLUG_TO_ADMIN_MENU: Record<string, AdminMenuKey> = {
  dashboard: 'dashboard',
  program: 'program',
  'foto-homepage': 'foto_homepage',
  'program-unggulan': 'program_unggulan',
  testimoni: 'testimoni',
  galeri: 'galeri',
  pengaturan: 'pengaturan',
}

export interface ParsedRoute {
  page: PageKey
  galleryCategory: string | null
  adminMenu: AdminMenuKey
  isAdminLoginPath: boolean
}

const cleanPathname = (pathname: string): string => {
  const normalized = pathname.replace(/\/+$/, '')
  return normalized || '/'
}

export function parseRoute(pathname: string = window.location.pathname): ParsedRoute {
  const path = cleanPathname(pathname)
  const lower = path.toLowerCase()

  if (lower === '/' || lower === '/beranda' || lower === '/home') {
    return { page: 'home', galleryCategory: null, adminMenu: 'dashboard', isAdminLoginPath: false }
  }
  if (lower === '/profil') {
    return { page: 'profil', galleryCategory: null, adminMenu: 'dashboard', isAdminLoginPath: false }
  }
  if (lower === '/program') {
    return { page: 'program', galleryCategory: null, adminMenu: 'dashboard', isAdminLoginPath: false }
  }
  if (lower === '/kontak') {
    return { page: 'kontak', galleryCategory: null, adminMenu: 'dashboard', isAdminLoginPath: false }
  }
  if (lower === '/galeri') {
    return { page: 'galeri', galleryCategory: null, adminMenu: 'dashboard', isAdminLoginPath: false }
  }
  if (lower.startsWith('/galeri/')) {
    const rawSlug = path.slice('/galeri/'.length).split('/')[0] || ''
    let decoded = rawSlug
    try {
      decoded = decodeURIComponent(rawSlug)
    } catch {
      decoded = rawSlug
    }
    return {
      page: 'galeri',
      galleryCategory: decoded ? decoded.toLowerCase() : null,
      adminMenu: 'dashboard',
      isAdminLoginPath: false,
    }
  }
  if (lower === '/admin') {
    return { page: 'admin', galleryCategory: null, adminMenu: 'dashboard', isAdminLoginPath: false }
  }
  if (lower === '/admin/login') {
    return { page: 'admin', galleryCategory: null, adminMenu: 'dashboard', isAdminLoginPath: true }
  }
  if (lower.startsWith('/admin/')) {
    const seg = lower.slice('/admin/'.length).split('/')[0] || 'dashboard'
    const menu = SLUG_TO_ADMIN_MENU[seg] ?? 'dashboard'
    return { page: 'admin', galleryCategory: null, adminMenu: menu, isAdminLoginPath: false }
  }

  return { page: 'home', galleryCategory: null, adminMenu: 'dashboard', isAdminLoginPath: false }
}

export function buildPagePath(page: PageKey, options?: { galleryCategory?: string | null; adminMenu?: AdminMenuKey }): string {
  switch (page) {
    case 'home':
      return '/'
    case 'profil':
      return '/profil'
    case 'program':
      return '/program'
    case 'galeri':
      return options?.galleryCategory
        ? `/galeri/${encodeURIComponent(options.galleryCategory)}`
        : '/galeri'
    case 'kontak':
      return '/kontak'
    case 'admin': {
      const menu = options?.adminMenu ?? 'dashboard'
      return `/admin/${ADMIN_MENU_SLUGS[menu]}`
    }
  }
}

export function buildAdminMenuPath(menu: AdminMenuKey): string {
  return `/admin/${ADMIN_MENU_SLUGS[menu]}`
}

export function navigateToPath(path: string, replace = false): void {
  const current = window.location.pathname + window.location.search
  if (current === path) return
  if (replace) {
    window.history.replaceState(null, '', path)
  } else {
    window.history.pushState(null, '', path)
  }
}
