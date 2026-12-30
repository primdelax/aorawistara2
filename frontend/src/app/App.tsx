// src/app/App.tsx
// ✅ SettingsProvider wraps seluruh app agar settings hanya di-fetch sekali

import { useState, useEffect } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { SettingsProvider } from './context/SettingsContext'
import { Navbar } from './components/Navbar'
import { Footer } from './components/Footer'
import { HomePage } from './components/HomePage'
import { ProfilPage } from './components/ProfilPage'
import { ProgramPage } from './components/ProgramPage'
import { GaleriPage } from './components/GaleriPage'
import { KontakPage } from './components/KontakPage'
import { AdminPage } from './components/AdminPage'
import { Settings } from 'lucide-react'

type Page = 'home' | 'profil' | 'program' | 'galeri' | 'kontak' | 'admin'

export default function App() {
  const [page, setPage] = useState<Page>('home')
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
  }, [page, reduceMotion])

  if (page === 'admin') {
    return (
      // Admin tetap dapat akses settings jika diperlukan
      <SettingsProvider>
        <motion.main
          key={page}
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.38, ease: [0.22, 1, 0.36, 1] }}
        >
          <AdminPage onExit={() => setPage('home')} />
        </motion.main>
      </SettingsProvider>
    )
  }

  return (
    <SettingsProvider>
      <div className="min-h-screen bg-white text-[#0A1F44]">
        <style>{`
          @keyframes marquee {
            0%   { transform: translateX(0); }
            100% { transform: translateX(-50%); }
          }
        `}</style>
        <Navbar current={page} onNavigate={(p) => setPage(p)} />
        <motion.main
          key={page}
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.38, ease: [0.22, 1, 0.36, 1] }}
        >
          {page === 'home'    && <HomePage   onNavigate={(p) => setPage(p as Page)} />}
          {page === 'profil'  && <ProfilPage />}
          {page === 'program' && <ProgramPage />}
          {page === 'galeri'  && <GaleriPage />}
          {page === 'kontak'  && <KontakPage />}
        </motion.main>
        <Footer />
        <button
          type="button"
          onClick={() => setPage('admin')}
          title="Panel Admin"
          aria-label="Buka Panel Admin"
          className="fixed bottom-6 right-6 z-50 w-12 h-12 rounded-full bg-[#0A1F44] hover:bg-[#E63946] hover:scale-105 text-white shadow-xl flex items-center justify-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E63946]"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>
    </SettingsProvider>
  )
}
