import { useEffect, useState } from 'react'
import { X, Star, Send, Loader2, CheckCircle2, AlertCircle, MessageSquareHeart } from 'lucide-react'
import { FEEDBACK_URL } from './config.js'
import { currentVersion, isApk } from './update.jsx'
import { openExternal } from './prices.js'

const LABELS = ['', 'Teruk', 'Kurang baik', 'Okey', 'Bagus', 'Sangat bagus!']
const LAST_KEY = 'subsidi-feedback-last'

export function FeedbackModal({ open, onClose }) {
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [message, setMessage] = useState('')
  const [name, setName] = useState('')
  const [trap, setTrap] = useState('')
  const [state, setState] = useState('form')
  const [err, setErr] = useState('')

  useEffect(() => { if (open) { setState('form'); setErr('') } }, [open])
  if (!open) return null

  const reset = () => { setRating(0); setHover(0); setMessage(''); setName('') }
  const canSend = rating > 0 || message.trim().length > 0

  const submit = async () => {
    if (!canSend) { setErr('Sila pilih bintang atau tulis cadangan.'); return }
    const last = parseInt(localStorage.getItem(LAST_KEY) || '0', 10)
    if (Date.now() - last < 60 * 1000) { setErr('Sila tunggu seminit sebelum hantar lagi.'); return }
    const ver = currentVersion()
    const payload = {
      rating, message: message.trim(), name: name.trim(), website: trap,
      platform: isApk() ? 'Android APK' : 'Web app',
      version: ver?.name ? `v${ver.name}` : 'web',
      ua: navigator.userAgent,
    }
    if (!FEEDBACK_URL) {
      // Belum disambung ke Cloudflare: buka borang GitHub sebagai ganti
      const t = encodeURIComponent(`${'★'.repeat(rating)}${'☆'.repeat(5 - rating)} — ${payload.message.slice(0, 50) || 'Rating'}`)
      const b = encodeURIComponent(`Rating: ${rating}/5\n\n${payload.message}\n\nNama: ${payload.name || '-'}\nPlatform: ${payload.platform} ${payload.version}`)
      openExternal(`https://github.com/mohdrozaimi205/Subsidy-Feedback/issues/new?title=${t}&body=${b}`)
      return
    }
    setState('sending'); setErr('')
    try {
      const res = await fetch(FEEDBACK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const j = await res.json().catch(() => ({}))
      if (!res.ok || !j.ok) throw new Error(j.error || 'HTTP ' + res.status)
      localStorage.setItem(LAST_KEY, String(Date.now()))
      reset(); setState('done')
    } catch {
      setState('form'); setErr('Gagal menghantar. Pastikan internet aktif dan cuba lagi.')
    }
  }

  const shown = hover || rating
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-sm w-full p-5 relative max-h-[85vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-3 right-3 w-7 h-7 rounded-full bg-secondary flex items-center justify-center hover:bg-destructive/10 hover:text-destructive transition-colors z-10"><X className="w-4 h-4" /></button>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center"><MessageSquareHeart className="w-4 h-4 text-primary-foreground" /></div>
          <div>
            <p className="text-xs font-bold text-primary uppercase tracking-wider">Feedback</p>
            <p className="text-[10px] text-muted-foreground">Bantu kami tambah baik app ini</p>
          </div>
        </div>

        {state === 'done' ? (
          <div className="flex flex-col items-center py-6 text-center">
            <CheckCircle2 className="w-12 h-12 text-green-500 mb-3" />
            <p className="text-sm font-bold text-foreground">Terima kasih!</p>
            <p className="text-xs text-muted-foreground mt-1">Feedback anda telah dihantar.</p>
            <button onClick={onClose} className="w-full bg-primary text-primary-foreground rounded-xl py-2.5 text-sm font-bold hover:bg-primary/90 transition-colors mt-5">Tutup</button>
          </div>
        ) : (
          <>
            <p className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2">Penilaian anda</p>
            <div className="rounded-xl bg-muted/50 border border-border p-3 mb-3 text-center">
              <div className="flex justify-center gap-1.5" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" aria-label={`${n} bintang`}
                    onClick={() => setRating(n === rating ? 0 : n)} onMouseEnter={() => setHover(n)}
                    className="p-0.5 transition-transform active:scale-90">
                    <Star className={`w-8 h-8 transition-colors ${n <= shown ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40'}`} strokeWidth={1.5} />
                  </button>
                ))}
              </div>
              <p className={`text-[11px] mt-1.5 h-4 font-semibold ${shown ? 'text-primary' : 'text-muted-foreground/60'}`}>{shown ? LABELS[shown] : 'Ketuk bintang untuk menilai'}</p>
            </div>

            <p className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2">Cadangan penambahbaikan</p>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4} maxLength={3000}
              placeholder="Apa yang perlu ditambah baik? Ciri baharu, masalah, atau komen..."
              className="w-full rounded-xl bg-secondary border border-border px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition-all resize-none mb-2" />
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Nama (pilihan)"
              className="w-full rounded-xl bg-secondary border border-border px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition-all" />
            <input value={trap} onChange={(e) => setTrap(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" name="website" />

            {err && <p className="flex items-center gap-1.5 text-[11px] text-destructive mt-2"><AlertCircle className="w-3.5 h-3.5 shrink-0" />{err}</p>}

            <button onClick={submit} disabled={state === 'sending'}
              className={`w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-colors mt-4 ${canSend ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'bg-primary/40 text-primary-foreground'}`}>
              {state === 'sending' ? <><Loader2 className="w-4 h-4 animate-spin" />Menghantar...</> : <><Send className="w-4 h-4" />Hantar</>}
            </button>
            <p className="text-[8px] text-muted-foreground/50 text-center mt-2">Feedback dihantar terus kepada pembangun app</p>
          </>
        )}
      </div>
    </div>
  )
}
