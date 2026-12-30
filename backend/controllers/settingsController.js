// backend/controllers/settingsController.js
const { pool } = require('../config/database')

const ALLOWED_KEYS = [
  'site_name', 'tagline', 'address', 'phone', 'email', 'instagram', 'facebook', 'youtube',
  'tiktok', 'maps_url', 'operational_hours', 'logo_url', 'about_text',
]

const DEFAULT_SETTINGS = {
  site_name: 'Aora',
  tagline: 'Lembaga Kursus',
  address: 'Jl Tambak Medokan Ayu 6-C/56B',
  phone: '0822 2591 6619 (pak hari)',
  email: 'info@aora.id',
  instagram: 'https://instagram.com/aora',
  facebook: 'https://facebook.com/aora',
  youtube: 'https://youtube.com/@aora',
  tiktok: 'https://tiktok.com/@aora',
  maps_url: 'https://share.google/SVdjuvR7RWXbMcyMe',
  operational_hours: 'Senin-Jumat 10.00-17.00',
  logo_url: null,
  about_text: 'Aora adalah Lembaga Kursus yang membentuk individu berdaya saing melalui kombinasi lifeskill praktis dan ekspresi seni.',
}

const getSettings = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT setting_key, setting_value FROM settings')
    const data = { ...DEFAULT_SETTINGS }
    rows.forEach(r => { data[r.setting_key] = r.setting_value })
    res.json({ success: true, message: 'Pengaturan berhasil diambil.', data })
  } catch (error) { next(error) }
}

const updateSettings = async (req, res, next) => {
  try {
    const entries = Object.entries(req.body).filter(([k]) => ALLOWED_KEYS.includes(k))
    if (!entries.length) return res.status(400).json({ success: false, message: 'Tidak ada data valid.' })

    for (const [key, value] of entries) {
      await pool.query(
        'INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value',
        [key, value ?? '']
      )
    }

    const [rows] = await pool.query('SELECT setting_key, setting_value FROM settings')
    const data = { ...DEFAULT_SETTINGS }
    rows.forEach(r => { data[r.setting_key] = r.setting_value })
    res.json({ success: true, message: 'Pengaturan berhasil disimpan.', data })
  } catch (error) { next(error) }
}

module.exports = { getSettings, updateSettings }
