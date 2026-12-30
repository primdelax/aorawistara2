// src/app/components/admin/AdminAccountsSection.tsx
// Khusus akun Full Access: daftar, tambah, edit username/password/hak akses, dan hapus akun.
// Password TIDAK PERNAH ditampilkan kembali dari backend.

import { useEffect, useState } from 'react'
import {
  dashboardApi,
  MENU_PERMISSION_LIST,
  formatAccessLabel,
  isFullAccess,
  type AdminUser,
  type PermissionKey,
} from '../../lib/api'
import {
  Users,
  Plus,
  Pencil,
  Trash2,
  X,
  Eye,
  EyeOff,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'

type PresetMode = 'full_access' | 'program' | 'galeri' | 'custom'

const inferMode = (perms: PermissionKey[]): PresetMode => {
  if (perms.includes('all_access')) return 'full_access'
  if (perms.length === 1 && perms[0] === 'program') return 'program'
  if (perms.length === 1 && perms[0] === 'galeri') return 'galeri'
  return 'custom'
}

export function AdminAccountsSection({
  currentUser,
  onCurrentUserUpdated,
  onToast,
}: {
  currentUser: AdminUser | null
  onCurrentUserUpdated?: (u: AdminUser) => void
  onToast: (type: 'ok' | 'err', msg: string) => void
}) {
  const [accounts, setAccounts] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<AdminUser | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<AdminUser | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [showPass, setShowPass] = useState(false)

  const [username, setUsername] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [preset, setPreset] = useState<PresetMode>('program')
  const [customPerms, setCustomPerms] = useState<Exclude<PermissionKey, 'all_access'>[]>(['program'])

  const load = async () => {
    setLoading(true)
    try {
      const list = await dashboardApi.getUsers()
      setAccounts(list)
    } catch (e: unknown) {
      onToast('err', e instanceof Error ? e.message : 'Gagal memuat daftar akun')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const openAdd = () => {
    setEditing(null)
    setUsername('')
    setName('')
    setPassword('')
    setShowPass(false)
    setPreset('program')
    setCustomPerms(['program'])
    setFormError('')
    setShowForm(true)
  }

  const openEdit = (acc: AdminUser) => {
    setEditing(acc)
    setUsername(acc.username)
    setName(acc.name || acc.username)
    setPassword('')
    setShowPass(false)
    const mode = inferMode(acc.permissions)
    setPreset(mode)
    setCustomPerms(
      acc.permissions.includes('all_access')
        ? MENU_PERMISSION_LIST.map((p) => p.key)
        : (acc.permissions.filter((p) => p !== 'all_access') as Exclude<PermissionKey, 'all_access'>[])
    )
    setFormError('')
    setShowForm(true)
  }

  const toggleCustomPerm = (key: Exclude<PermissionKey, 'all_access'>) => {
    setCustomPerms((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    )
  }

  const resolveSelectedPermissions = (): PermissionKey[] => {
    if (preset === 'full_access') return ['all_access']
    if (preset === 'program') return ['program']
    if (preset === 'galeri') return ['galeri']
    return customPerms
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanUser = username.trim().toLowerCase()
    if (!/^[a-z0-9._-]{3,32}$/.test(cleanUser)) {
      setFormError('Username harus 3–32 karakter (huruf, angka, titik, _, - tanpa @).')
      return
    }
    if (!editing && password.length < 6) {
      setFormError('Password akun baru minimal 6 karakter.')
      return
    }
    if (editing && password && password.length < 6) {
      setFormError('Password baru minimal 6 karakter.')
      return
    }
    const permissions = resolveSelectedPermissions()
    if (permissions.length === 0) {
      setFormError('Pilih minimal satu hak akses menu.')
      return
    }

    setSaving(true)
    setFormError('')
    try {
      if (editing) {
        const res = await dashboardApi.updateUser(editing.id, {
          username: cleanUser,
          name: name.trim() || cleanUser,
          ...(password ? { password } : {}),
          permissions,
        })
        if (currentUser && res.data.id === currentUser.id && onCurrentUserUpdated) {
          localStorage.setItem('aora_user', JSON.stringify(res.data))
          onCurrentUserUpdated(res.data)
        }
        onToast('ok', 'Akun berhasil diperbarui!')
      } else {
        await dashboardApi.createUser({
          username: cleanUser,
          name: name.trim() || cleanUser,
          password,
          permissions,
        })
        onToast('ok', 'Akun baru berhasil ditambahkan!')
      }
      setShowForm(false)
      await load()
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan akun.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteConfirm) return
    try {
      await dashboardApi.deleteUser(deleteConfirm.id)
      setDeleteConfirm(null)
      onToast('ok', 'Akun berhasil dihapus!')
      await load()
    } catch (err: unknown) {
      setDeleteConfirm(null)
      onToast('err', err instanceof Error ? err.message : 'Gagal menghapus akun.')
    }
  }

  const fullAccessCount = accounts.filter((a) => isFullAccess(a)).length

  return (
    <div className="bg-white rounded-2xl border border-[#0A1F44]/10 overflow-hidden">
      <div className="px-6 py-5 border-b border-[#0A1F44]/10 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#0A1F44] rounded-xl flex items-center justify-center text-white shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-[#0A1F44]" style={{ fontWeight: 900, fontSize: 17 }}>
              Manajemen Akun Admin
            </h3>
            <p className="text-[#0A1F44]/55 text-xs">
              Khusus Full Access. Password tersimpan terenkripsi dan tidak pernah ditampilkan kembali.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 bg-[#E63946] hover:bg-[#c42d3a] text-white px-5 py-2.5 rounded-xl text-sm transition-colors"
          style={{ fontWeight: 800 }}
        >
          <Plus className="w-4 h-4" /> Tambah Akun
        </button>
      </div>

      <div className="p-6">
        {loading ? (
          <div className="py-12 text-center text-[#0A1F44]/45">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
            <p className="text-sm">Memuat daftar akun...</p>
          </div>
        ) : accounts.length === 0 ? (
          <p className="text-sm text-[#0A1F44]/50 text-center py-8">Belum ada akun aktif.</p>
        ) : (
          <div className="space-y-3">
            {accounts.map((acc) => {
              const isSelf = currentUser?.id === acc.id
              const isLastFull = isFullAccess(acc) && fullAccessCount <= 1
              return (
                <div
                  key={acc.id}
                  className="aora-card rounded-2xl p-4 flex items-center justify-between flex-wrap gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="aora-card-icon-red w-10 h-10 rounded-full flex items-center justify-center text-sm shrink-0"
                      style={{ fontWeight: 900 }}
                    >
                      {(acc.username[0] ?? 'A').toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="aora-card-title text-sm truncate" style={{ fontWeight: 800 }}>
                        {acc.username}{' '}
                        {isSelf && (
                          <span className="aora-card-muted text-[11px] font-semibold">(Anda)</span>
                        )}
                      </p>
                      <div className="mt-1 flex items-center gap-2 flex-wrap">
                        <span
                          className={`${isFullAccess(acc) ? 'aora-card-chip-accent' : 'aora-card-chip'} inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px]`}
                          style={{ fontWeight: 800 }}
                        >
                          {isFullAccess(acc) && <ShieldCheck className="w-3 h-3" />}
                          {formatAccessLabel(acc.permissions)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(acc)}
                      aria-label={`Edit akun ${acc.username}`}
                      className="aora-card-btn-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs"
                      style={{ fontWeight: 800 }}
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteConfirm(acc)}
                      disabled={isSelf || isLastFull}
                      title={
                        isSelf
                          ? 'Tidak bisa menghapus akun sendiri'
                          : isLastFull
                          ? 'Akun Full Access terakhir tidak dapat dihapus'
                          : `Hapus akun ${acc.username}`
                      }
                      aria-label={`Hapus akun ${acc.username}`}
                      className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#E63946]/10 text-[#E63946] hover:bg-[#E63946] hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Akun */}
      {showForm && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={editing ? 'Edit Akun' : 'Tambah Akun'}
        >
          <form onSubmit={handleSave} className="bg-white rounded-3xl w-full max-w-lg my-4 shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-[#0A1F44]/10 flex items-center justify-between">
              <h3 className="text-[#0A1F44]" style={{ fontWeight: 900, fontSize: 20 }}>
                {editing ? `Edit Akun: ${editing.username}` : 'Tambah Akun Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Tutup form akun"
                className="w-9 h-9 rounded-xl bg-[#F4F6FA] flex items-center justify-center text-[#0A1F44]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              {formError && (
                <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
                  {formError}
                </div>
              )}

              <div>
                <label htmlFor="acc-username" className="text-[#0A1F44]/70 text-xs uppercase tracking-widest block mb-1.5" style={{ fontWeight: 800 }}>
                  Username Login *
                </label>
                <input
                  id="acc-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.replace(/\s/g, '').toLowerCase())}
                  placeholder="mis. adminprogram"
                  required
                  className="w-full bg-[#F4F6FA] px-4 py-3 rounded-xl outline-none border border-transparent focus:border-[#E63946] text-sm text-[#0A1F44]"
                />
                <p className="text-[#0A1F44]/45 text-xs mt-1">Huruf kecil/angka, titik, _, atau - (3–32 karakter, tanpa spasi).</p>
              </div>

              <div>
                <label htmlFor="acc-name" className="text-[#0A1F44]/70 text-xs uppercase tracking-widest block mb-1.5" style={{ fontWeight: 800 }}>
                  Nama Tampilan (opsional)
                </label>
                <input
                  id="acc-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="mis. Staf Program"
                  className="w-full bg-[#F4F6FA] px-4 py-3 rounded-xl outline-none border border-transparent focus:border-[#E63946] text-sm text-[#0A1F44]"
                />
              </div>

              <div>
                <label htmlFor="acc-password" className="text-[#0A1F44]/70 text-xs uppercase tracking-widest block mb-1.5" style={{ fontWeight: 800 }}>
                  {editing ? 'Password Baru (kosongkan jika tidak diganti)' : 'Password *'}
                </label>
                <div className="relative">
                  <input
                    id="acc-password"
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={editing ? 'Biarkan kosong bila tidak berubah' : 'Minimal 6 karakter'}
                    required={!editing}
                    autoComplete="new-password"
                    className="w-full bg-[#F4F6FA] px-4 py-3 pr-11 rounded-xl outline-none border border-transparent focus:border-[#E63946] text-sm text-[#0A1F44]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#0A1F44]/50 hover:text-[#0A1F44]"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <span className="text-[#0A1F44]/70 text-xs uppercase tracking-widest block mb-2" style={{ fontWeight: 800 }}>
                  Hak Akses *
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                  {(
                    [
                      { key: 'full_access', label: 'Full Access' },
                      { key: 'program', label: 'Program' },
                      { key: 'galeri', label: 'Galeri' },
                      { key: 'custom', label: 'Kustom' },
                    ] as { key: PresetMode; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setPreset(opt.key)}
                      className={`px-3 py-2.5 rounded-xl text-xs border transition-colors ${
                        preset === opt.key
                          ? 'bg-[#0A1F44] text-white border-[#0A1F44]'
                          : 'bg-[#F4F6FA] text-[#0A1F44] border-[#0A1F44]/10 hover:bg-[#0A1F44] hover:text-white'
                      }`}
                      style={{ fontWeight: 800 }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {preset === 'custom' && (
                  <div className="bg-[#F4F6FA] rounded-2xl p-4 space-y-2.5 border border-[#0A1F44]/10">
                    <p className="text-xs text-[#0A1F44]/60 mb-1" style={{ fontWeight: 700 }}>
                      Centang menu yang boleh diakses akun ini:
                    </p>
                    {MENU_PERMISSION_LIST.map((item) => {
                      const checked = customPerms.includes(item.key)
                      return (
                        <label
                          key={item.key}
                          className="flex items-start gap-3 cursor-pointer p-2 rounded-xl hover:bg-white transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCustomPerm(item.key)}
                            className="mt-1 accent-[#E63946] w-4 h-4"
                          />
                          <span>
                            <span className="block text-sm text-[#0A1F44]" style={{ fontWeight: 800 }}>
                              {item.label}
                            </span>
                            <span className="block text-xs text-[#0A1F44]/55">{item.desc}</span>
                          </span>
                        </label>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 border-t border-[#0A1F44]/10 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-5 py-2.5 rounded-xl text-[#0A1F44]/65 hover:bg-[#F4F6FA] text-sm"
                style={{ fontWeight: 700 }}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-[#E63946] hover:bg-[#c42d3a] disabled:opacity-60 text-white px-6 py-2.5 rounded-xl text-sm"
                style={{ fontWeight: 800 }}
              >
                {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Buat Akun'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteConfirm && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi hapus akun"
        >
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-8 h-8 text-[#E63946]" />
            </div>
            <h3 className="text-[#0A1F44] mb-2" style={{ fontWeight: 900, fontSize: 20 }}>
              Hapus Akun?
            </h3>
            <p className="text-[#0A1F44]/65 text-sm mb-1">Akun berikut akan dinonaktifkan dan tidak bisa login lagi:</p>
            <p className="text-[#0A1F44] text-sm mb-6" style={{ fontWeight: 900 }}>
              {deleteConfirm.username}
            </p>
            <div className="flex gap-3 justify-center">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="px-6 py-3 rounded-xl border border-[#0A1F44]/15 text-[#0A1F44] text-sm"
                style={{ fontWeight: 700 }}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="bg-[#E63946] hover:bg-[#c42d3a] text-white px-6 py-3 rounded-xl text-sm"
                style={{ fontWeight: 800 }}
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
