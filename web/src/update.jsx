import { useEffect, useState } from 'react'
import { X, Download, RefreshCw, CheckCircle2, AlertCircle, Loader2, ExternalLink } from 'lucide-react'
import { openExternal, WEB_URL, APP_VERSION, scheduleSlots } from './prices.js'

// Semak versi APK terbaru di GitHub Releases
const RELEASE_API = 'https://api.github.com/repos/mohdrozaimi205/Subsidy/releases/latest'
export const RELEASES_PAGE = 'https://github.com/mohdrozaimi205/Subsidy/releases/latest'
const SKIP_KEY = 'subsidi-update-reminded'

export const isApk = () => !!window.AndroidBridge?.getVersionCode
export function currentVersion() {
  if (!isApk()) return null
  try { return { code: window.AndroidBridge.getVersionCode(), name: window.AndroidBridge.getVersionName() } } catch { return null }
}

// Nota "Apa yang baharu" (dikemaskini bersama web app di GitHub Pages)
export async function fetchWhatsNew() {
  try {
    const res = await fetch(WEB_URL + 'whatsnew.json?t=' + Date.now(), { cache: 'no-store' })
    if (!res.ok) return null
    const j = await res.json()
    return j && Array.isArray(j.items) ? j : null
  } catch { return null }
}

export async function fetchLatest() {
  const res = await fetch(RELEASE_API, { cache: 'no-store', headers: { Accept: 'application/vnd.github+json' } })
  if (!res.ok) throw new Error('HTTP ' + res.status)
  const r = await res.json()
  const tag = r.tag_name || ''
  const num = parseInt((tag.match(/(\d+)\s*$/) || [])[1] || '0', 10)
  const apk = (r.assets || []).find((a) => a.name?.toLowerCase().endsWith('.apk'))
  const notes = await fetchWhatsNew()
  return { tag, num, url: apk?.browser_download_url || r.html_url || RELEASES_PAGE, date: r.published_at, notes }
}

// Semak senyap bila APK dibuka: tunjuk popup jika ada versi baharu (sekali sehari bagi setiap versi)
export function useAutoUpdateCheck(onFound) {
  useEffect(() => {
    const cur = currentVersion()
    if (!cur) return
    const t = setTimeout(async () => {
      try {
        const latest = await fetchLatest()
        if (latest.num > cur.code) {
          let seen = {}
          try { seen = JSON.parse(localStorage.getItem(SKIP_KEY) || '{}') } catch {}
          if (seen.tag === latest.tag && Date.now() - seen.at < 24 * 3600 * 1000) return
          localStorage.setItem(SKIP_KEY, JSON.stringify({ tag: latest.tag, at: Date.now() }))
          onFound(latest)
        }
      } catch {}
    }, 2500)
    return () => clearTimeout(t)
  }, [])
}

export function UpdateModal({ open, onClose, preset }) {
  const [state, setState] = useState('idle')
  const [latest, setLatest] = useState(null)
  const cur = currentVersion()

  const check = async () => {
    setState('loading')
    try {
      const l = await fetchLatest()
      setLatest(l)
      setState(cur && l.num > cur.code ? 'available' : 'latest')
    } catch {
      setState('error')
    }
  }
  useEffect(() => {
    if (!open) return
    if (preset) { setLatest(preset); setState('available') } else check()
  }, [open])

  if (!open) return null
  const fmtDate = (d) => { try { return new Date(d).toLocaleDateString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric' }) } catch { return '' } }
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-sm w-full p-5 relative">
        <button onClick={onClose} className="absolute top-3 right-3 w-7 h-7 rounded-full bg-secondary flex items-center justify-center hover:bg-destructive/10 hover:text-destructive transition-colors z-10"><X className="w-4 h-4" /></button>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center"><RefreshCw className="w-4 h-4 text-primary-foreground" /></div>
          <div>
            <p className="text-xs font-bold text-primary uppercase tracking-wider">Check for Update</p>
            <p className="text-[10px] text-muted-foreground">Versi semasa: {cur?.name ? `v${cur.name}` : '—'}</p>
          </div>
        </div>

        {state === 'loading' && (
          <div className="flex flex-col items-center py-8">
            <Loader2 className="w-8 h-8 text-primary animate-spin mb-3" />
            <p className="text-xs text-muted-foreground">Menyemak versi terbaru...</p>
          </div>
        )}
        {state === 'latest' && (
          <div className="flex flex-col items-center py-6 text-center">
            <CheckCircle2 className="w-10 h-10 text-green-500 mb-3" />
            <p className="text-sm font-bold text-foreground">Anda guna versi terkini</p>
            <p className="text-[10px] text-muted-foreground mt-1">Tiada kemaskini baharu buat masa ini.</p>
          </div>
        )}
        {state === 'available' && latest && (
          <div className="py-2">
            <div className="rounded-xl bg-primary/10 border border-primary/20 p-4 text-center mb-4">
              <p className="text-[10px] font-bold text-primary uppercase tracking-wider mb-1">Versi baharu tersedia</p>
              <p className="text-2xl font-extrabold text-primary">{latest.tag}</p>
              {latest.date && <p className="text-[10px] text-muted-foreground mt-1">Dikeluarkan {fmtDate(latest.date)}</p>}
            </div>
            {latest.notes && <WhatsNewList notes={latest.notes} />}
            <InAppDownload url={latest.url} onClose={onClose} />
          </div>
        )}
        {state === 'error' && (
          <div className="flex flex-col items-center py-6 text-center">
            <AlertCircle className="w-8 h-8 text-destructive mb-3" />
            <p className="text-xs text-foreground mb-4">Tidak dapat menyemak kemaskini. Pastikan internet aktif.</p>
            <div className="flex gap-2">
              <button onClick={check} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold"><RefreshCw className="w-3 h-3" />Cuba Lagi</button>
              <button onClick={() => openExternal(RELEASES_PAGE)} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-bold"><ExternalLink className="w-3 h-3" />GitHub</button>
            </div>
          </div>
        )}
        {state !== 'available' && (
          <button onClick={onClose} className="w-full bg-secondary text-foreground rounded-xl py-2.5 text-sm font-bold hover:bg-secondary/80 transition-colors mt-3">Tutup</button>
        )}
      </div>
    </div>
  )
}

export function WhatsNewList({ notes }) {
  return (
    <div className="rounded-xl bg-muted/50 border border-border p-3 mb-4 text-left">
      <p className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-1">Apa yang baharu</p>
      {notes.title && <p className="text-xs font-bold text-primary mb-1.5">{notes.title}</p>}
      <ul className="space-y-1.5">
        {notes.items.map((it, i) => <li key={i} className="text-[11px] text-foreground leading-snug">{it}</li>)}
      </ul>
    </div>
  )
}

// Web app sahaja: jika tab dibiarkan terbuka dan versi baharu keluar, tunjuk popup "Muat semula"
export function WebUpdatePrompt() {
  const [notes, setNotes] = useState(null)
  useEffect(() => {
    if (isApk() || !location.protocol.startsWith('http')) return
    const check = async () => {
      const n = await fetchWhatsNew()
      if (n && Number(n.version) > APP_VERSION) setNotes(n)
    }
    const t = setTimeout(check, 3000)
    const stop = scheduleSlots(check)
    const onVis = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', onVis)
    return () => { clearTimeout(t); stop(); document.removeEventListener('visibilitychange', onVis) }
  }, [])
  if (!notes) return null
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-sm w-full p-5 relative">
        <button onClick={() => setNotes(null)} className="absolute top-3 right-3 w-7 h-7 rounded-full bg-secondary flex items-center justify-center hover:bg-destructive/10 hover:text-destructive transition-colors z-10"><X className="w-4 h-4" /></button>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center"><RefreshCw className="w-4 h-4 text-primary-foreground" /></div>
          <div>
            <p className="text-xs font-bold text-primary uppercase tracking-wider">Versi baharu tersedia</p>
            {notes.date && <p className="text-[10px] text-muted-foreground">Dikemaskini {notes.date}</p>}
          </div>
        </div>
        <WhatsNewList notes={notes} />
        <button onClick={() => location.reload()} className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-xl py-2.5 text-sm font-bold hover:bg-primary/90 transition-colors">
          <RefreshCw className="w-4 h-4" />Muat Semula Sekarang
        </button>
      </div>
    </div>
  )
}

// Muat turun & pasang terus dalam app (APK baharu). APK lama tanpa fungsi ini guna browser.
function InAppDownload({ url, onClose }) {
  const can = !!window.AndroidBridge?.downloadUpdate
  const [pct, setPct] = useState(null)
  useEffect(() => {
    if (pct === null || pct === 100 || pct === -2) return
    const t = setInterval(() => {
      try { setPct(window.AndroidBridge.getUpdateProgress()) } catch { setPct(-2) }
    }, 400)
    return () => clearInterval(t)
  }, [pct])

  const start = () => {
    if (!can) { openExternal(url); onClose(); return }
    try { window.AndroidBridge.downloadUpdate(url); setPct(0) } catch { openExternal(url); onClose() }
  }
  const btn = 'w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-xl py-2.5 text-sm font-bold hover:bg-primary/90 transition-colors'

  if (pct === null) return (
    <>
      <button onClick={start} className={btn}><Download className="w-4 h-4" />Kemaskini Sekarang</button>
      <p className="text-[9px] text-muted-foreground text-center mt-2 leading-relaxed">
        {can ? 'App akan muat turun sendiri, kemudian tekan Install. Data anda kekal.' : 'Selepas muat turun siap, buka fail APK dan tekan Install. Data anda kekal.'}
      </p>
    </>
  )
  if (pct === -2) return (
    <>
      <p className="flex items-center justify-center gap-1.5 text-xs text-destructive mb-3"><AlertCircle className="w-4 h-4" />Muat turun gagal. Pastikan internet aktif.</p>
      <button onClick={start} className={btn}><RefreshCw className="w-4 h-4" />Cuba Lagi</button>
      <button onClick={() => { openExternal(url); onClose() }} className="w-full text-[11px] text-muted-foreground underline mt-2">Muat turun guna browser</button>
    </>
  )
  if (pct === 100) return (
    <>
      <div className="flex flex-col items-center text-center mb-3">
        <CheckCircle2 className="w-9 h-9 text-green-500 mb-2" />
        <p className="text-sm font-bold text-foreground">Muat turun siap</p>
        <p className="text-[11px] text-muted-foreground mt-0.5">Tekan <b>Install</b> pada skrin yang keluar.</p>
      </div>
      <button onClick={() => window.AndroidBridge.installUpdate()} className={btn}><Download className="w-4 h-4" />Pasang Sekarang</button>
    </>
  )
  const shown = Math.max(0, pct)
  return (
    <div className="py-1">
      <div className="flex justify-between text-[11px] font-semibold text-foreground mb-1.5">
        <span className="flex items-center gap-1.5"><Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />Memuat turun...</span>
        <span className="tabular-nums">{shown}%</span>
      </div>
      <div className="h-2.5 rounded-full bg-secondary overflow-hidden">
        <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${shown}%` }} />
      </div>
      <p className="text-[9px] text-muted-foreground text-center mt-2">Jangan tutup app semasa muat turun.</p>
    </div>
  )
}
