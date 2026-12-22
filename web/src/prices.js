// Logik harga minyak: ambil dari data.gov.my dan kemaskini ikut jadual tetap
// 12:00 pagi, 6:00 pagi, 12:00 tengah hari, 6:00 petang (waktu Malaysia), tanpa henti.

export const API_URL = 'https://api.data.gov.my/data-catalogue?id=fuelprice&limit=10&sort=-date'

export const SLOT_MS = 6 * 60 * 60 * 1000 // 6 jam
const MYT_OFFSET = 8 * 60 * 60 * 1000 // UTC+8

// Masa mula slot semasa (00:00 / 06:00 / 12:00 / 18:00 MYT) dalam epoch ms
export function currentSlotStart(now = Date.now()) {
  return Math.floor((now + MYT_OFFSET) / SLOT_MS) * SLOT_MS - MYT_OFFSET
}
export function nextSlotStart(now = Date.now()) {
  return currentSlotStart(now) + SLOT_MS
}

export const DEFAULT_PRICES = {
  date: '2026-09-24', ron95: 4.57, ron97: 5.05, diesel: 5.42, euro5: 5.62,
  ron95_change: 0.2, ron97_change: 0.2, diesel_change: 0.15, euro5_change: 0.15,
}

export const PETROL_SUBSIDY = [
  { label: 'Budi95', price: 1.99 },
  { label: 'SKPS', price: 2.05 },
  { label: 'e-Nelayan', price: 1.65 },
]
export const DIESEL_SUBSIDY = [
  { label: 'Budi Diesel', price: 2.1, dec: 2 },
  { label: 'SKDS', price: 1.881, dec: 4 },
  { label: 'SKDS 2.0', price: 2.15, dec: 2 },
]

export const CACHE_KEY = 'subsidi-fuelprice-cache-v8'
export const MANUAL_KEY = 'subsidi-fuelprice-manual-v3'
export const HISTORY_KEY = 'subsidi-price-history-v1'
export const SEEN_KEY = 'subsidi-seen-version'
export const APP_VERSION = 10

export const CHANGELOG = [
  { version: 'v10', date: '22 Dis 2026', items: ['⬇️ Kemaskini app terus dari dalam app — tekan sekali, muat turun sendiri, terus Install', '🔔 Notifikasi telefon bila versi baharu app tersedia'] },
  { version: 'v9', date: '22 Dis 2026', items: ['🧾 Butiran jumlah kini ikut format resit asal EDC: AMOUNT PUMPED, SUBSIDY & AMOUNT PAID', '💳 Dipaparkan dalam Cash Card SKDS 2.0, SKDS 1.0, eNelayan & Full Amount', '✅ Pengiraan kekal sama — staf boleh semak terus dengan resit pelanggan'] },
  { version: 'v8', date: '05 Okt 2026', items: ['📍 Cari stesen minyak berdekatan dengan GPS', '📜 Rekod sejarah harga minyak mingguan', '⛽ Harga pasaran terkini dikemaskini'] },
  { version: 'v7', date: '24 Sep 2026', items: ['⛽ Harga pasaran dikemaskini (RON95 RM4.57, RON97 RM5.05)', '🛢️ Diesel B7 ditambah (RM5.62)'] },
  { version: 'v6', date: '17 Sep 2026', items: ['📜 Ciri rekod sejarah harga minyak ditambah', '🎨 Penambahbaikan UI mod gelap'] },
  { version: 'v5', date: '20 Ogo 2026', items: ['🛢️ Diesel B10 ditukar nama kepada Bio Diesel', '⛽ Harga pasaran dikemaskini'] },
  { version: 'v4', date: '06 Ogo 2026', items: ['🚢 e-Nelayan harga subsidi dikemaskini ke RM1.65/L', 'ℹ️ Pop-up info SKDS 1.0 & e-Nelayan'] },
]

function readJSON(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v ?? fallback } catch { return fallback }
}

// Ambil data mentah API. Satu permintaan dikongsi bagi setiap slot 6 jam.
// force=true -> abaikan cache (digunakan bila masuk slot baharu atau tekan "Kemaskini").
let inflight = null
export async function fetchRaw(force = false) {
  const slot = currentSlotStart()
  if (!force) {
    const c = readJSON(CACHE_KEY, null)
    if (c && c.fetchedAt >= slot && Array.isArray(c.rows)) return c.rows
  }
  if (inflight) return inflight
  inflight = (async () => {
    try {
      const res = await fetch(API_URL, { cache: 'no-store' })
      if (!res.ok) throw new Error('HTTP ' + res.status)
      const rows = await res.json()
      if (!Array.isArray(rows)) throw new Error('Bad data')
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ rows, fetchedAt: Date.now() })) } catch {}
      return rows
    } finally {
      inflight = null
    }
  })()
  return inflight
}

// Bentuk data untuk popup "Harga Minyak Terkini"
export function toPopupData(rows) {
  const level = rows.find((d) => d.series_type === 'level')
  const weekly = rows.find((d) => d.series_type === 'change_weekly')
  if (!level) throw new Error('No data')
  return {
    date: level.date,
    ron95: level.ron95,
    ron97: level.ron97,
    diesel: level.diesel,
    euro5: level.diesel + 0.2,
    ron95_change: weekly?.ron95 ?? 0,
    ron97_change: weekly?.ron97 ?? 0,
    diesel_change: weekly?.diesel ?? 0,
    euro5_change: weekly?.diesel ?? 0,
  }
}

export function saveHistory(p) {
  try {
    const list = readJSON(HISTORY_KEY, [])
    if (list.some((o) => o.date === p.date)) return
    const rec = { date: p.date, ron95: p.ron95, ron97: p.ron97, diesel: p.diesel, euro5: p.euro5 }
    list.push(rec)
    if (list.length > 10) localStorage.setItem(HISTORY_KEY, JSON.stringify([rec]))
    else localStorage.setItem(HISTORY_KEY, JSON.stringify(list))
  } catch {}
}

// Hook kecil: panggil cb() pada setiap 00:00 / 06:00 / 12:00 / 18:00 MYT, tanpa henti.
// Juga semak semula bila app dibuka semula (telefon tidur menyebabkan timer tertangguh).
export function scheduleSlots(cb) {
  let timer
  let lastSlot = currentSlotStart()
  const arm = () => {
    clearTimeout(timer)
    const wait = Math.max(1000, nextSlotStart() - Date.now() + 2000)
    timer = setTimeout(() => { lastSlot = currentSlotStart(); cb(); arm() }, wait)
  }
  const onWake = () => {
    if (document.visibilityState !== 'visible') return
    const s = currentSlotStart()
    if (s !== lastSlot) { lastSlot = s; cb() }
    arm()
  }
  arm()
  document.addEventListener('visibilitychange', onWake)
  window.addEventListener('focus', onWake)
  window.__subsidyResume = onWake // dipanggil oleh APK bila app disambung semula
  return () => {
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', onWake)
    window.removeEventListener('focus', onWake)
  }
}

// Format tarikh
export function rangeFull(date) {
  const t = new Date(date), s = new Date(t)
  s.setDate(t.getDate() + 6)
  const f = (l) => `${String(l.getDate()).padStart(2, '0')}/${String(l.getMonth() + 1).padStart(2, '0')}/${l.getFullYear()}`
  return `${f(t)} hingga ${f(s)}`
}
export function rangeShort(date) {
  const t = new Date(date), s = new Date(t)
  s.setDate(t.getDate() + 6)
  const f = (l) => `${String(l.getDate()).padStart(2, '0')}/${String(l.getMonth() + 1).padStart(2, '0')}`
  return `${f(t)} - ${f(s)}`
}
const MONTHS = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis']
export function rangeMonth(date) {
  const t = new Date(date), s = new Date(t)
  s.setDate(t.getDate() + 6)
  return `${t.getDate()} ${MONTHS[t.getMonth()]} - ${s.getDate()} ${MONTHS[s.getMonth()]} ${s.getFullYear()}`
}

// Jambatan ke APK Android (jika ada)
export const WEB_URL = 'https://mohdrozaimi205.github.io/Subsidy/'
export function openExternal(url) {
  if (window.AndroidBridge?.openExternal) window.AndroidBridge.openExternal(url)
  else window.open(url, '_blank')
}
export async function shareApp(title) {
  const url = location.protocol.startsWith('http') && !location.hostname.endsWith('androidplatform.net') ? location.href : WEB_URL
  if (window.AndroidBridge?.share) { window.AndroidBridge.share(title, url); return }
  if (navigator.share) { try { await navigator.share({ title, url }) } catch {} return }
  try { await navigator.clipboard.writeText(url); alert('Link app disalin ke papan klip!') } catch { prompt('Salin link ini:', url) }
}
