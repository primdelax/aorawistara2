// src/app/components/admin/AdminLogin.tsx
import { useState } from 'react'
import { authApi } from '../../lib/api'
import { Logo } from '../Logo'
import { Eye, EyeOff, ArrowLeft } from 'lucide-react'

export function AdminLogin({ onLogin, onBack }: { onLogin: () => void; onBack: () => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = username.trim()
    if (!trimmed) {
      setError('Username wajib diisi.')
      return
    }
    if (trimmed.includes('@')) {
      setError('Login sekarang menggunakan username, bukan email. Masukkan username akun Anda.')
      return
    }
    if (!/^[A-Za-z0-9._-]{3,32}$/.test(trimmed)) {
      setError('Username 3–32 karakter (huruf, angka, titik, underscore, atau strip).')
      return
    }
    if (!password) {
      setError('Password wajib diisi.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await authApi.login(trimmed.toLowerCase(), password)
      onLogin()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login gagal. Periksa username dan password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0A1F44] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="admin-login-card bg-white rounded-3xl p-8 sm:p-10 border-2 border-[#E63946]">
          <div className="flex justify-center mb-8">
            <Logo className="h-14" />
          </div>
          <h1
            className="text-[#0A1F44] text-center mb-1"
            style={{ fontWeight: 900, fontSize: 28, letterSpacing: '-0.03em' }}
          >
            Panel Admin
          </h1>
          <p className="text-[#0A1F44]/60 text-center text-sm mb-8">
            Masuk memakai <strong>username</strong> dan password akun Aora
          </p>

          {error && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm mb-5"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-username"
                className="text-[#0A1F44] text-xs uppercase tracking-widest block mb-2"
                style={{ fontWeight: 800 }}
              >
                Username
              </label>
              <input
                id="login-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
                autoComplete="username"
                placeholder="Masukkan username"
                className="w-full bg-[#F4F6FA] px-4 py-3 rounded-xl outline-none border border-transparent focus:border-[#E63946] focus:bg-white focus:ring-2 ring-[#E63946]/25 text-[#0A1F44] transition-all"
              />
              <p className="text-[#0A1F44]/45 text-xs mt-1.5">
                Login tidak lagi memakai email.
              </p>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="text-[#0A1F44] text-xs uppercase tracking-widest block mb-2"
                style={{ fontWeight: 800 }}
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Masukkan password"
                  className="w-full bg-[#F4F6FA] px-4 py-3 pr-12 rounded-xl outline-none border border-transparent focus:border-[#E63946] focus:bg-white focus:ring-2 ring-[#E63946]/25 text-[#0A1F44] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#0A1F44]/50 hover:text-[#0A1F44] hover:bg-[#0A1F44]/5 transition-colors"
                >
                  {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#E63946] hover:bg-[#c42d3a] disabled:opacity-60 text-white py-3.5 rounded-xl mt-2 transition-colors shadow-lg shadow-[#E63946]/20"
              style={{ fontWeight: 800, fontSize: 15 }}
            >
              {loading ? 'Memproses...' : 'Masuk ke Dashboard'}
            </button>

            <button
              type="button"
              onClick={onBack}
              className="w-full border border-[#0A1F44]/15 hover:bg-[#0B0D12] hover:text-white hover:border-[#0B0D12] text-[#0A1F44] py-3 rounded-xl mt-2 transition-colors flex items-center justify-center gap-2"
              style={{ fontWeight: 700, fontSize: 14 }}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </button>
          </form>
        </div>
        <p className="text-center text-white/40 text-xs mt-6">
          Aora Wistara © {new Date().getFullYear()}
        </p>
      </div>
    </div>
  )
}
