import { useEffect, useState } from 'react'
import {
  Fuel, Droplets, Truck, Layers, Ship, MapPin, History, Share2, Sun, Moon, RefreshCw, RotateCcw, X,
  Sparkles, Pencil, Check, Navigation, Loader2, AlertCircle, ExternalLink, Clock,
} from 'lucide-react'
import {
  fetchRaw, toPopupData, saveHistory, scheduleSlots, rangeFull, rangeShort, rangeMonth,
  DEFAULT_PRICES, PETROL_SUBSIDY, DIESEL_SUBSIDY, MANUAL_KEY, HISTORY_KEY, SEEN_KEY, APP_VERSION, CHANGELOG,
  openExternal, shareApp,
} from './prices.js'
import { UpdateModal, useAutoUpdateCheck, isApk, currentVersion, RELEASES_PAGE, WebUpdatePrompt } from './update.jsx'
import { Download, MessageSquareHeart } from 'lucide-react'
import { FeedbackModal } from './feedback.jsx'

const inputBig = 'w-full rounded-xl bg-secondary border border-border font-semibold text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition-all'
const inputSmall = 'w-full rounded-lg bg-secondary border border-border px-2.5 py-2 text-sm font-semibold text-foreground placeholder:text-muted-foreground/40 outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition-all'

/* ---------- Kad BUDI (BUDI Madani / BUDI Diesel) ---------- */
function BudiCard({ title, subsidyPrice: t = 0, marketPrice: s = 0, badgeColor, compact: k }) {
  const [amt, setAmt] = useState('')
  const [lit, setLit] = useState('')
  const x = parseFloat(amt) || 0
  const S = parseFloat(lit) || 0
  const liters = S > 0 ? S : x > 0 ? x / t : 0
  const paid = S > 0 ? S * t : x
  const marketLiters = liters > 0 ? liters * (t / s) : 0
  const value = liters * s
  const saved = value - paid
  const reset = () => { setAmt(''); setLit('') }
  return (
    <div className={`rounded-2xl bg-card border border-border ${k ? 'p-3' : 'p-5'} shadow-sm h-full`}>
      <div className={`flex items-center justify-between ${k ? 'mb-3' : 'mb-4'}`}>
        <div className={`flex items-center ${k ? 'gap-1.5' : 'gap-2.5'}`}>
          <div className={`${k ? 'w-6 h-6' : 'w-8 h-8'} rounded-lg ${badgeColor} flex items-center justify-center`}>
            <Droplets className={`${k ? 'w-3 h-3' : 'w-4 h-4'} text-white`} />
          </div>
          <div>
            <h2 className={`${k ? 'text-[11px]' : 'text-sm'} font-bold text-foreground uppercase tracking-wide`}>{title}</h2>
            <p className="text-[9px] text-muted-foreground">RM {t.toFixed(2)}/L</p>
          </div>
        </div>
        <button onClick={reset} className={`flex items-center gap-1 ${k ? 'px-2 py-1' : 'px-3 py-1.5'} rounded-xl bg-secondary hover:bg-destructive/10 hover:text-destructive transition-colors text-xs font-medium text-muted-foreground`}>
          <RotateCcw className="w-3 h-3" />{!k && 'Reset'}
        </button>
      </div>
      <div className={`flex gap-2 ${k ? 'mb-3' : 'mb-4'}`}>
        <div className="flex-1 rounded-xl bg-secondary p-2">
          <p className="text-[9px] text-muted-foreground mb-0.5">Pasaran</p>
          <p className={`${k ? 'text-xs' : 'text-base'} font-bold text-foreground`}>RM {s.toFixed(2)}</p>
        </div>
        <div className="flex-1 rounded-xl bg-primary/10 p-2">
          <p className="text-[9px] text-primary mb-0.5">Subsidi</p>
          <p className={`${k ? 'text-xs' : 'text-base'} font-bold text-primary`}>RM {t.toFixed(2)}</p>
        </div>
      </div>
      <div className={`${k ? 'mb-3' : 'mb-4'} space-y-2`}>
        <div>
          <label className="text-[10px] text-muted-foreground mb-1 block">Jumlah (RM)</label>
          <input type="number" inputMode="decimal" placeholder="0.00" value={amt}
            onChange={(e) => { setAmt(e.target.value); setLit('') }}
            className={`${inputBig} ${k ? 'px-2.5 py-2 text-sm' : 'px-4 py-3 text-base'}`} />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex-1 border-t border-border" />
          <span className="text-[9px] text-muted-foreground font-medium">ATAU</span>
          <div className="flex-1 border-t border-border" />
        </div>
        <div>
          <label className="text-[10px] text-muted-foreground mb-1 block">Liter (L)</label>
          <input type="number" inputMode="decimal" placeholder="0.00" value={lit}
            onChange={(e) => { setLit(e.target.value); setAmt('') }}
            className={`${inputBig} ${k ? 'px-2.5 py-2 text-sm' : 'px-4 py-3 text-base'}`} />
        </div>
      </div>
      {x > 0 || S > 0 ? (
        <div className="space-y-2">
          <div className="rounded-xl bg-primary/10 border border-primary/20 p-3 text-center">
            <p className="text-[9px] text-primary/70 font-medium mb-0.5">Nilai Minyak</p>
            <p className={`${k ? 'text-2xl' : 'text-4xl'} font-extrabold text-primary`}>RM {value.toFixed(2)}</p>
          </div>
          <div className="rounded-xl bg-muted/60 p-2.5 space-y-1.5">
            <Row label="Liter (subsidi)" value={`${liters.toFixed(2)} L`} compact={k} />
            <Row label="Liter (pasaran)" value={`${marketLiters.toFixed(2)} L`} muted compact={k} />
            <div className="border-t border-border pt-1.5">
              <Row label="Jimat" value={`RM ${saved.toFixed(2)}`} compact={k} />
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-muted/40 border border-dashed border-border p-4 text-center">
          <p className="text-xs text-muted-foreground">Masukkan Jumlah</p>
        </div>
      )}
    </div>
  )
}

function Row({ label, value, muted, compact: o }) {
  return (
    <div className="flex justify-between items-center">
      <span className={`${o ? 'text-[9px]' : 'text-xs'} ${muted ? 'text-muted-foreground/60 line-through' : 'text-muted-foreground'}`}>{label}</span>
      <span className={`${o ? 'text-[10px]' : 'text-sm'} font-semibold ${muted ? 'text-muted-foreground/60' : 'text-foreground'}`}>{value}</span>
    </div>
  )
}

/* ---------- Paparan gaya resit BHP (AMOUNT PUMPED / SUBSIDY / AMOUNT PAID) ---------- */
function Receipt({ pumped, subsidy, paid, liters, market }) {
  const Row = ({ label, value, big }) => (
    <div className={`flex flex-wrap items-baseline justify-between gap-x-1 ${big ? 'mt-1.5 pt-1.5 border-t border-dashed border-stone-300 dark:border-stone-600' : ''}`}>
      <span className={`${big ? 'text-[10px] font-extrabold' : 'text-[9px] font-semibold'} tracking-tighter whitespace-nowrap`}>{label}</span>
      <span className={`ml-auto tabular-nums whitespace-nowrap ${big ? 'text-[15px] font-extrabold text-primary' : 'text-[11px] font-bold'}`}>{value.toFixed(2)}</span>
    </div>
  )
  return (
    <div className="rounded-lg bg-[#fffdf7] dark:bg-stone-900 border border-dashed border-stone-300 dark:border-stone-600 px-2 py-2 font-mono text-stone-800 dark:text-stone-100">
      <p className="text-center text-[8px] tracking-[0.25em] text-stone-400 mb-1.5">· RESIT ·</p>
      <p className="text-right text-[8px] font-semibold text-stone-400 -mb-0.5">MYR</p>
      <div className="space-y-0.5">
        <Row label="AMOUNT PUMPED" value={pumped} />
        <Row label="SUBSIDY" value={subsidy} />
        <Row label="AMOUNT PAID" value={paid} big />
      </div>
      <p className="text-center text-[8px] text-stone-400 mt-1.5 pt-1 border-t border-dashed border-stone-200 dark:border-stone-700">{liters.toFixed(2)} L × RM {market.toFixed(2)}</p>
    </div>
  )
}

/* ---------- Cash Card: subsidi ditolak terus ---------- */
function CashCalc({ label, fleetPrice: t = 0, marketPrice: s = 0, subsidyPerLiter: o, Icon, color }) {
  const [amt, setAmt] = useState('')
  const [lit, setLit] = useState('')
  const v = parseFloat(amt) || 0
  const pay = o != null ? Math.max(s - o, 0) : t
  const S = parseFloat(lit) || 0
  const liters = S > 0 ? S : v > 0 ? v / s : 0
  const subsidy = liters * (s - pay)
  const total = liters * pay
  return (
    <div className="flex-1 min-w-0 rounded-xl border border-border bg-muted/30 p-3 flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <div className={`w-6 h-6 rounded-lg ${color} flex items-center justify-center`}><Icon className="w-3 h-3 text-white" /></div>
          <span className="text-xs font-bold text-foreground uppercase">{label}</span>
        </div>
        <button onClick={() => { setAmt(''); setLit('') }} className="p-1 rounded-lg bg-secondary hover:bg-destructive/10 transition-colors">
          <RotateCcw className="w-3 h-3 text-muted-foreground" />
        </button>
      </div>
      <div className="flex gap-1.5 text-[10px]">
        <div className="flex-1 bg-secondary rounded-lg px-2 py-1.5">
          <p className="text-muted-foreground">Pasaran</p>
          <p className="font-bold text-foreground">RM {s.toFixed(2)}</p>
        </div>
        <div className="flex-1 bg-primary/10 rounded-lg px-2 py-1.5">
          <p className="text-primary/70">{o != null ? 'Bayar' : 'Fleet'}</p>
          <p className="font-bold text-primary">RM {pay.toFixed(2)}</p>
        </div>
      </div>
      <div>
        <label className="text-[10px] text-muted-foreground block mb-1">Jumlah Keseluruhan (RM)</label>
        <input type="number" inputMode="decimal" placeholder="0.00" value={amt} onChange={(e) => { setAmt(e.target.value); setLit('') }} className={inputSmall} />
        <div className="flex items-center gap-2 my-1.5">
          <div className="flex-1 border-t border-border" /><span className="text-[9px] text-muted-foreground">ATAU</span><div className="flex-1 border-t border-border" />
        </div>
        <label className="text-[10px] text-muted-foreground block mb-1">Liter (L)</label>
        <input type="number" inputMode="decimal" placeholder="0.00" value={lit} onChange={(e) => { setLit(e.target.value); setAmt('') }} className={inputSmall} />
      </div>
      {v > 0 || S > 0 ? (
        <Receipt pumped={liters * s} subsidy={subsidy} paid={total} liters={liters} market={s} />
      ) : (
        <div className="rounded-xl border border-dashed border-border p-4 text-center"><p className="text-[10px] text-muted-foreground">Masukkan jumlah</p></div>
      )}
    </div>
  )
}

function CashCardSection({ ron95Market, dieselMarket, fleetRon95, fleetDiesel, subsidyPerLiter, title = 'Cash Card', subtitle = 'Subsidi ditolak terus • Customer bayar baki tunai' }) {
  return (
    <div className="rounded-2xl bg-card border border-border p-5 shadow-sm">
      <div className="mb-4">
        <h2 className="text-sm font-bold text-foreground uppercase tracking-wide">{title}</h2>
        <p className="text-[10px] text-muted-foreground mt-0.5">{subtitle}</p>
      </div>
      <div className="flex gap-3">
        <CashCalc label="Diesel" fleetPrice={fleetDiesel} marketPrice={dieselMarket} subsidyPerLiter={subsidyPerLiter} Icon={Truck} color="bg-stone-500" />
        <CashCalc label="Petrol" fleetPrice={fleetRon95} marketPrice={ron95Market} subsidyPerLiter={subsidyPerLiter} Icon={Droplets} color="bg-amber-500" />
      </div>
    </div>
  )
}

/* ---------- Cash Card Full Amount ---------- */
function FullCalc({ label, fleetPrice: t = 0, marketPrice: s = 0, Icon, color }) {
  const [amt, setAmt] = useState('')
  const [lit, setLit] = useState('')
  const y = parseFloat(amt) || 0
  const v = parseFloat(lit) || 0
  const liters = v > 0 ? v : y > 0 ? y / t : 0
  const value = liters * s
  return (
    <div className="flex-1 min-w-0 rounded-xl border border-border bg-muted/30 p-3 flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <div className={`w-6 h-6 rounded-lg ${color} flex items-center justify-center`}><Icon className="w-3 h-3 text-white" /></div>
          <span className="text-sm font-bold text-foreground uppercase">{label}</span>
        </div>
        <button onClick={() => { setAmt(''); setLit('') }} className="p-1 rounded-lg bg-secondary hover:bg-destructive/10 transition-colors">
          <RotateCcw className="w-3 h-3 text-muted-foreground" />
        </button>
      </div>
      <div className="flex gap-1.5 text-[10px]">
        <div className="flex-1 bg-secondary rounded-lg px-2 py-1.5">
          <p className="text-muted-foreground">Fleet</p>
          <p className="font-bold text-foreground">RM {t.toFixed(2)}</p>
        </div>
        <div className="flex-1 bg-primary/10 rounded-lg px-2 py-1.5">
          <p className="text-primary/70">Pasaran</p>
          <p className="font-bold text-primary">RM {s.toFixed(2)}</p>
        </div>
      </div>
      <div>
        <label className="text-[10px] text-muted-foreground block mb-1">Jumlah Bayaran (RM)</label>
        <input type="number" inputMode="decimal" placeholder="0.00" value={amt} onChange={(e) => { setAmt(e.target.value); setLit('') }} className={inputSmall} />
        <div className="flex items-center gap-2 my-1.5">
          <div className="flex-1 border-t border-border" /><span className="text-[9px] text-muted-foreground">ATAU</span><div className="flex-1 border-t border-border" />
        </div>
        <label className="text-[10px] text-muted-foreground block mb-1">Liter (L)</label>
        <input type="number" inputMode="decimal" placeholder="0.00" value={lit} onChange={(e) => { setLit(e.target.value); setAmt('') }} className={inputSmall} />
      </div>
      {y > 0 || v > 0 ? (
        <Receipt pumped={value} subsidy={liters * (s - t)} paid={liters * t} liters={liters} market={s} />
      ) : (
        <div className="rounded-xl border border-dashed border-border p-4 text-center"><p className="text-[10px] text-muted-foreground">Masukkan Jumlah</p></div>
      )}
    </div>
  )
}

function FullAmountSection({ ron95Market, dieselMarket, fleetRon95, fleetDiesel }) {
  return (
    <div className="rounded-2xl bg-card border border-border p-5 shadow-sm">
      <div className="mb-4">
        <h2 className="text-sm font-bold text-foreground uppercase tracking-wide">Cash Card Full Amount</h2>
        <p className="text-[10px] text-muted-foreground mt-0.5">Nilai minyak = (Bayaran ÷ Harga Fleet) × Harga Pasaran</p>
      </div>
      <div className="flex gap-3">
        <FullCalc label="Diesel" fleetPrice={fleetDiesel} marketPrice={dieselMarket} Icon={Truck} color="bg-stone-500" />
        <FullCalc label="Petrol" fleetPrice={fleetRon95} marketPrice={ron95Market} Icon={Droplets} color="bg-amber-500" />
      </div>
    </div>
  )
}

/* ---------- Popup Harga Minyak Terkini ---------- */
function ChangeBadge({ change: r }) {
  if (!r) return null
  const down = r < 0
  return (
    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-md whitespace-nowrap ${down ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
      {`${down ? 'Turun' : 'Naik'} RM ${Math.abs(r).toFixed(2)}`}
    </span>
  )
}

function readManual() { try { return JSON.parse(localStorage.getItem(MANUAL_KEY) || 'null') } catch { return null } }

function PricePopup() {
  const [open, setOpen] = useState(false)
  const [data, setData] = useState(DEFAULT_PRICES)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(DEFAULT_PRICES)
  const [seen, setSeen] = useState(0)

  const load = async (force = false) => {
    setLoading(true)
    try {
      const api = toPopupData(await fetchRaw(force))
      const manual = readManual()
      if (manual && manual.date >= api.date) { setData(manual); setDraft(manual); saveHistory(manual) }
      else { setData(api); setDraft(api); saveHistory(api); localStorage.removeItem(MANUAL_KEY) }
    } catch {
      const manual = readManual()
      if (manual) { setData(manual); setDraft(manual); saveHistory(manual) }
    }
    setLoading(false)
  }

  useEffect(() => {
    setOpen(true)
    setSeen(parseInt(localStorage.getItem(SEEN_KEY) || '0', 10))
    if (!readManual()) localStorage.setItem(MANUAL_KEY, JSON.stringify(DEFAULT_PRICES))
    let hist = []
    try { hist = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]') } catch {}
    if (hist.length === 0) localStorage.setItem(HISTORY_KEY, JSON.stringify([
      { date: '2026-09-17', ron95: 4.37, ron97: 4.85, diesel: 5.27, euro5: 5.47 },
      { date: '2026-09-24', ron95: 4.57, ron97: 5.05, diesel: 5.42, euro5: 5.62 },
    ]))
    load()
    return scheduleSlots(() => load(true))
  }, [])

  const save = () => { localStorage.setItem(MANUAL_KEY, JSON.stringify(draft)); saveHistory(draft); setData({ ...draft }); setEditing(false) }
  const close = () => { localStorage.setItem(SEEN_KEY, String(APP_VERSION)); setOpen(false) }

  const T = editing ? draft : data
  const rows = [
    { label: 'RON 95', price: T.ron95, change: T.ron95_change, editKey: 'ron95', changeKey: 'ron95_change' },
    { label: 'RON 97', price: T.ron97, change: T.ron97_change, editKey: 'ron97', changeKey: 'ron97_change' },
    { label: 'BIO DIESEL', price: T.diesel, change: T.diesel_change, editKey: 'diesel', changeKey: 'diesel_change' },
    { label: 'DIESEL B7', price: T.euro5, change: T.euro5_change, editKey: 'euro5', changeKey: 'euro5_change' },
  ]
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-sm w-full p-5 relative max-h-[85vh] overflow-y-auto">
        <button onClick={close} className="absolute top-3 right-3 w-7 h-7 rounded-full bg-secondary flex items-center justify-center hover:bg-destructive/10 hover:text-destructive transition-colors z-10"><X className="w-4 h-4" /></button>
        <div className="flex items-center gap-2.5 mb-3">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center"><Fuel className="w-4 h-4 text-primary-foreground" /></div>
          <div className="flex-1">
            <p className="text-xs font-bold text-primary uppercase tracking-wider">Harga Minyak Terkini</p>
            <div className="flex items-center gap-1.5">
              <p className="text-[10px] text-muted-foreground">{rangeFull(data.date)}</p>
              {loading && <RefreshCw className="w-2.5 h-2.5 text-primary animate-spin" />}
            </div>
          </div>
          <button onClick={editing ? save : () => setEditing(true)} className="flex items-center gap-1 px-2 py-1 mr-7 rounded-lg bg-secondary hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors text-[10px] font-medium">
            {editing ? <Check className="w-3 h-3" /> : <Pencil className="w-3 h-3" />}{editing ? 'Simpan' : 'Edit'}
          </button>
        </div>
        <p className="text-xs text-foreground mb-1 font-semibold">Salam Sejahtera,</p>
        <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
          Berikut ialah senarai harga produk petroleum bagi tempoh{' '}
          <span className="font-semibold text-foreground">{rangeFull(data.date)}</span>
        </p>
        {seen < APP_VERSION && (
          <div className="rounded-xl bg-primary/5 border border-primary/15 p-3 mb-3">
            <div className="flex items-center gap-1.5 mb-2">
              <Sparkles className="w-3 h-3 text-primary" />
              <p className="text-[10px] font-bold text-primary uppercase tracking-wider">Sejarah Kemaskini</p>
            </div>
            <div className="space-y-2.5">
              {CHANGELOG.map((w) => {
                const isNew = parseInt(w.version.slice(1), 10) > seen
                return (
                  <div key={w.version} className={isNew ? '' : 'opacity-60'}>
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-[10px] font-bold text-foreground">{w.version}</span>
                      <span className="text-[9px] text-muted-foreground">{w.date}</span>
                      {isNew && <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-md bg-primary text-primary-foreground">BAHARU</span>}
                    </div>
                    <ul className="text-[10px] text-foreground space-y-0.5 pl-1">{w.items.map((it, i) => <li key={i}>{it}</li>)}</ul>
                  </div>
                )
              })}
            </div>
          </div>
        )}
        <p className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2">Harga Pasaran</p>
        <div className="rounded-xl bg-muted/50 border border-border overflow-hidden mb-3">
          {rows.map((w, A) => (
            <div key={w.label} className={`flex items-center justify-between px-3 py-2 ${A < rows.length - 1 ? 'border-b border-border' : ''}`}>
              <span className="text-xs font-semibold text-foreground flex-1">{w.label}</span>
              {editing ? (
                <div className="flex items-center gap-1.5">
                  <input type="number" step="0.01" value={draft[w.editKey]} onChange={(e) => { const val = parseFloat(e.target.value) || 0; setDraft((O) => ({ ...O, [w.editKey]: val })) }} className="w-16 text-xs font-bold text-right border border-primary/30 rounded px-1.5 py-1 outline-none bg-background text-foreground" />
                  <input type="number" step="0.01" value={draft[w.changeKey]} onChange={(e) => { const val = parseFloat(e.target.value) || 0; setDraft((O) => ({ ...O, [w.changeKey]: val })) }} className="w-14 text-[10px] text-right border border-primary/30 rounded px-1.5 py-1 outline-none bg-background text-muted-foreground" />
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-foreground">RM {w.price.toFixed(2)}</span>
                  <ChangeBadge change={w.change} />
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="border-t border-border my-3" />
        <p className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2">Petrol Dengan Harga Subsidi</p>
        <SubsidyList list={PETROL_SUBSIDY} className="mb-3" />
        <div className="border-t border-border my-3" />
        <p className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2">Diesel Dengan Harga Subsidi</p>
        <SubsidyList list={DIESEL_SUBSIDY} className="mb-4" />
        <button onClick={close} className="w-full bg-primary text-primary-foreground rounded-xl py-2.5 text-sm font-bold hover:bg-primary/90 transition-colors">Faham, Tutup</button>
        <p className="text-[8px] text-muted-foreground/50 text-center mt-2">Sumber: data.gov.my • Kemaskini setiap 6 jam (12AM, 6AM, 12PM, 6PM)</p>
      </div>
    </div>
  )
}

function SubsidyList({ list, className }) {
  return (
    <div className={`rounded-xl bg-muted/50 border border-border overflow-hidden ${className}`}>
      {list.map((w, A) => (
        <div key={w.label} className={`flex items-center justify-between px-3 py-2 ${A < list.length - 1 ? 'border-b border-border' : ''}`}>
          <span className="text-xs font-semibold text-foreground">{w.label}</span>
          <div className="flex items-center gap-2">
            <span className="text-sm font-extrabold text-primary">RM {w.price.toFixed(w.dec || 2)}</span>
            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">Kekal</span>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ---------- Stesen minyak berdekatan (GPS + OpenStreetMap) ---------- */
const BRANDS = [
  { name: 'Petronas', patterns: ['petronas'], bg: '#00A859', fg: '#ffffff', short: 'P' },
  { name: 'Shell', patterns: ['shell'], bg: '#FBCE07', fg: '#DD1D21', short: 'S' },
  { name: 'BHP', patterns: ['bhp', 'boustead'], bg: '#0d5c2e', fg: '#ffffff', short: 'BHP' },
  { name: 'Petron', patterns: ['petron'], bg: '#0066B3', fg: '#ffffff', short: 'PE' },
  { name: 'Caltex', patterns: ['caltex'], bg: '#00529C', fg: '#ffffff', short: 'C' },
  { name: 'Buraq', patterns: ['buraq'], bg: '#7c2d12', fg: '#ffffff', short: 'BU' },
  { name: 'FIVE', patterns: ['five'], bg: '#E6007E', fg: '#ffffff', short: 'F' },
  { name: 'ESSO', patterns: ['esso', 'exxon', 'mobil'], bg: '#CC0000', fg: '#ffffff', short: 'E' },
  { name: 'ProJet', patterns: ['projet'], bg: '#0033A0', fg: '#ffffff', short: 'PJ' },
]
function findBrand(name) {
  if (!name) return null
  const t = name.toLowerCase()
  for (const b of BRANDS) if (b.patterns.some((p) => t.includes(p))) return b
  return null
}
function haversine(a, b, c, d) {
  const u = ((c - a) * Math.PI) / 180, e = ((d - b) * Math.PI) / 180
  const h = Math.sin(u / 2) ** 2 + Math.cos((a * Math.PI) / 180) * Math.cos((c * Math.PI) / 180) * Math.sin(e / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}
const fmtDist = (r) => (r < 1 ? `${Math.round(r * 1000)} m` : `${r.toFixed(1)} km`)
function fmtEta(r) {
  if (r < 1) return '< 1 min'
  if (r < 60) return `${Math.round(r)} min`
  return `${Math.floor(r / 60)}j ${Math.round(r % 60)}m`
}
async function fetchStations(lat, lon) {
  const q = `[out:json][timeout:25];(node["amenity"="fuel"](around:10000,${lat},${lon});way["amenity"="fuel"](around:10000,${lat},${lon}););out center 50;`
  const res = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })
  if (!res.ok) throw new Error('Overpass API failed')
  return (await res.json()).elements.map((d) => {
    const la = d.type === 'way' ? d.center?.lat : d.lat
    const lo = d.type === 'way' ? d.center?.lon : d.lon
    if (la == null || lo == null) return null
    const name = d.tags?.name || d.tags?.operator || d.tags?.brand || null
    return { id: d.id, lat: la, lon: lo, name, tags: d.tags || {} }
  }).filter(Boolean)
}

function StationsModal({ open, onClose }) {
  const [state, setState] = useState('idle')
  const [list, setList] = useState([])
  const [err, setErr] = useState('')
  const locate = () => {
    setState('loading'); setErr('')
    if (!navigator.geolocation) { setState('error'); setErr('Peranti anda tidak menyokong GPS.'); return }
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const { latitude: L, longitude: T } = pos.coords
      try {
        const w = (await fetchStations(L, T))
          .map((A) => ({ ...A, distance: haversine(L, T, A.lat, A.lon) * 1.4, brand: findBrand(A.name), displayName: A.name || 'Stesen Minyak' }))
          .sort((A, k) => A.distance - k.distance).slice(0, 20)
          .map((A) => ({ ...A, eta: (A.distance / 40) * 60 }))
        setList(w); setState('success')
      } catch {
        setState('error'); setErr('Tidak dapat memuatkan data stesen minyak. Cuba lagi atau cari di Google Maps.')
      }
    }, (e) => {
      setState('error')
      setErr(e.code === 1 ? 'Akses lokasi dinafikan. Sila benarkan akses GPS ("When using this app" atau "Always allow") untuk guna ciri ini.'
        : e.code === 2 ? 'Lokasi tidak tersedia. Pastikan GPS diaktifkan.'
          : e.code === 3 ? 'Permintaan lokasi tamat masa. Cuba lagi.' : 'Tidak dapat mendapatkan lokasi.')
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 })
  }
  useEffect(() => { if (open) locate() }, [open])
  const nav = (s) => openExternal(`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}&travelmode=driving`)
  const gmaps = () => openExternal('https://www.google.com/maps/search/?api=1&query=petrol+station+near+me')
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-md w-full p-5 relative max-h-[85vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-3 right-3 w-7 h-7 rounded-full bg-secondary flex items-center justify-center hover:bg-destructive/10 hover:text-destructive transition-colors z-10"><X className="w-4 h-4" /></button>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center"><Navigation className="w-4 h-4 text-primary-foreground" /></div>
          <div>
            <p className="text-xs font-bold text-primary uppercase tracking-wider">Stesen Minyak Berdekatan</p>
            <p className="text-[10px] text-muted-foreground">Data dari OpenStreetMap</p>
          </div>
        </div>
        {state === 'loading' && (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-primary animate-spin mb-3" />
            <p className="text-xs text-muted-foreground">Mendapatkan lokasi anda...</p>
            <p className="text-[10px] text-muted-foreground/60 mt-1">Sila benarkan akses GPS jika diminta</p>
          </div>
        )}
        {state === 'error' && (
          <div className="flex flex-col items-center justify-center py-8">
            <AlertCircle className="w-8 h-8 text-destructive mb-3" />
            <p className="text-xs text-foreground text-center mb-4 max-w-xs">{err}</p>
            <div className="flex gap-2">
              <button onClick={locate} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors"><RefreshCw className="w-3 h-3" />Cuba Lagi</button>
              <button onClick={gmaps} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-bold hover:bg-secondary/80 transition-colors"><ExternalLink className="w-3 h-3" />Google Maps</button>
            </div>
          </div>
        )}
        {state === 'success' && (
          <>
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10px] text-muted-foreground">{list.length} stesen ditemui dalam 10 km</p>
              <button onClick={locate} className="flex items-center gap-1 px-2 py-1 rounded-lg bg-secondary hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors text-[10px] font-medium"><RefreshCw className="w-3 h-3" />Refresh</button>
            </div>
            {list.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8">
                <Fuel className="w-8 h-8 text-muted-foreground/40 mb-3" />
                <p className="text-xs text-muted-foreground text-center mb-4">Tiada stesen minyak ditemui berdekatan.</p>
                <button onClick={gmaps} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors"><ExternalLink className="w-3 h-3" />Cari di Google Maps</button>
              </div>
            ) : (
              <div className="space-y-2">
                {list.map((s, i) => (
                  <button key={`${s.id}-${i}`} onClick={() => nav(s)} className="w-full flex items-center gap-3 p-3 rounded-xl bg-muted/50 border border-border hover:border-primary/30 hover:bg-primary/5 transition-all text-left">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0" style={{ background: s.brand?.bg || '#64748b', color: s.brand?.fg || '#ffffff' }}>
                      {s.brand?.short || <Fuel className="w-4 h-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-foreground truncate">{s.displayName}</p>
                      {s.brand && <p className="text-[9px] text-muted-foreground">{s.brand.name}</p>}
                      <div className="flex items-center gap-3 mt-1">
                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground"><MapPin className="w-2.5 h-2.5" />{fmtDist(s.distance)}</span>
                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground"><Clock className="w-2.5 h-2.5" />{fmtEta(s.eta)}</span>
                      </div>
                    </div>
                    <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center"><Navigation className="w-3.5 h-3.5 text-primary" /></div>
                  </button>
                ))}
              </div>
            )}
            <p className="text-[8px] text-muted-foreground/50 text-center mt-3">Jarak dianggarkan • ETA berdasarkan 40 km/j • Klik untuk navigasi</p>
          </>
        )}
      </div>
    </div>
  )
}

/* ---------- Modal info & rekod harga ---------- */
function InfoModal({ open, onClose, title, Icon, children }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-sm w-full p-5 relative max-h-[85vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-3 right-3 w-7 h-7 rounded-full bg-secondary flex items-center justify-center hover:bg-destructive/10 hover:text-destructive transition-colors z-10"><X className="w-4 h-4" /></button>
        <div className="flex items-center gap-2.5 mb-3">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0"><Icon className="w-4 h-4 text-primary-foreground" /></div>
          <p className="text-xs font-bold text-primary uppercase tracking-wider pr-6">{title}</p>
        </div>
        {children}
        <button onClick={onClose} className="w-full bg-primary text-primary-foreground rounded-xl py-2.5 text-sm font-bold hover:bg-primary/90 transition-colors mt-4">Tutup</button>
      </div>
    </div>
  )
}

function HistoryModal({ open, onClose }) {
  const [list, setList] = useState([])
  useEffect(() => {
    if (open) { try { setList(JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')) } catch { setList([]) } }
  }, [open])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-sm w-full p-5 relative max-h-[85vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-3 right-3 w-7 h-7 rounded-full bg-secondary flex items-center justify-center hover:bg-destructive/10 hover:text-destructive transition-colors z-10"><X className="w-4 h-4" /></button>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center"><History className="w-4 h-4 text-primary-foreground" /></div>
          <div>
            <p className="text-xs font-bold text-primary uppercase tracking-wider">Rekod Perubahan Harga</p>
            <p className="text-[10px] text-muted-foreground">Sejarah harga minyak mingguan</p>
          </div>
        </div>
        {list.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-6 text-center"><p className="text-xs text-muted-foreground">Tiada rekod lagi</p></div>
        ) : (
          <div className="rounded-xl bg-muted/50 border border-border overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-secondary">
                  {['Tarikh', '95', '97', 'Bio', 'B7'].map((h, i) => (
                    <th key={h} className={`px-2 py-2 ${i ? 'text-right' : 'text-left'} text-[10px] font-bold text-foreground uppercase`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((l, u) => (
                  <tr key={l.date} className={u < list.length - 1 ? 'border-b border-border' : ''}>
                    <td className="px-2 py-2 text-[10px] font-medium text-muted-foreground whitespace-nowrap">{rangeShort(l.date)}</td>
                    <td className="px-2 py-2 text-right text-xs font-bold text-foreground">{l.ron95.toFixed(2)}</td>
                    <td className="px-2 py-2 text-right text-xs font-bold text-foreground">{l.ron97.toFixed(2)}</td>
                    <td className="px-2 py-2 text-right text-xs font-bold text-foreground">{l.diesel.toFixed(2)}</td>
                    <td className="px-2 py-2 text-right text-xs font-bold text-foreground">{l.euro5.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <button onClick={onClose} className="w-full bg-primary text-primary-foreground rounded-xl py-2.5 text-sm font-bold hover:bg-primary/90 transition-colors mt-4">Tutup</button>
        <p className="text-[8px] text-muted-foreground/50 text-center mt-2">Maksimum 10 rekod • Disimpan automatik</p>
      </div>
    </div>
  )
}

/* ---------- Komponen kecil harga boleh edit ---------- */
function EditableText({ value, onChange }) {
  const [editing, setEditing] = useState(false)
  const [v, setV] = useState(value)
  if (editing) {
    return <input autoFocus value={v} onChange={(d) => setV(d.target.value)} onBlur={() => { onChange(v); setEditing(false) }}
      onKeyDown={(d) => d.key === 'Enter' && (onChange(v), setEditing(false))}
      className="text-[10px] text-primary border-b border-primary/40 outline-none bg-transparent w-36 text-right" />
  }
  return <span className="text-[10px] text-foreground font-medium cursor-pointer hover:text-primary" onClick={() => { setV(value); setEditing(true) }}>{value} ✎</span>
}

function PriceTile({ label, sublabel, value, onChange, accent, dotColor }) {
  const [editing, setEditing] = useState(false)
  const [v, setV] = useState(String(value))
  useEffect(() => { setV(String(value)) }, [value])
  const commit = () => { const x = parseFloat(v); if (!isNaN(x) && x > 0) onChange(x); setEditing(false) }
  if (editing) {
    return (
      <div className="bg-card rounded-xl p-2.5 border border-border">
        <p className="text-[9px] text-muted-foreground mb-0.5">{label}</p>
        <input autoFocus type="number" step="0.01" inputMode="decimal" value={v} onChange={(x) => setV(x.target.value)} onBlur={commit} onKeyDown={(x) => x.key === 'Enter' && commit()}
          className="w-full text-xs font-semibold text-foreground border border-primary/30 rounded px-1 py-0.5 outline-none bg-background" />
      </div>
    )
  }
  return (
    <div className="rounded-xl p-2.5 bg-card cursor-pointer hover:bg-card/80 transition-colors border border-border/50" onClick={() => { setV(String(value)); setEditing(true) }}>
      <div className="flex items-center gap-1 mb-0.5">
        {dotColor && <span className={`w-2 h-2 rounded-full ${dotColor} inline-block`} />}
        <p className="text-[9px] text-muted-foreground">{label}</p>
      </div>
      <p className={`text-sm font-extrabold ${accent ? 'text-primary' : 'text-foreground'}`}>RM {typeof value === 'number' ? value.toFixed(2) : value}</p>
      <p className="text-[8px] text-muted-foreground/60">{sublabel} • ketuk edit</p>
    </div>
  )
}

/* ---------- Skrin utama ---------- */
const TABS = [
  { id: 'budi95', label: 'BUDI Madani', Icon: Droplets },
  { id: 'diesel', label: 'Cash Card (SKDS 2.0)', Icon: Truck },
  { id: 'skds1', label: 'Cash Card (SKDS 1.0)', Icon: Layers },
  { id: 'enelayan', label: 'ENelayan', Icon: Ship },
]

export default function App() {
  const [ron95, setRon95] = useState(4.57)
  const [diesel, setDiesel] = useState(5.42)
  const [fleetRon95, setFleetRon95] = useState(2.05)
  const [fleetDiesel, setFleetDiesel] = useState(2.15)
  const [budi95, setBudi95] = useState(1.99)
  const [budiDiesel] = useState(2.1)
  const [budiDieselMarket, setBudiDieselMarket] = useState(5.42)
  const [period, setPeriod] = useState('24 Sep - 30 Sep 2026')
  const [, setEuro5] = useState(5.62)
  const [tab, setTab] = useState('budi95')
  const [dark, setDark] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [srcDate, setSrcDate] = useState(null)
  const [info, setInfo] = useState(null)
  const [showHistory, setShowHistory] = useState(false)
  const [showStations, setShowStations] = useState(false)
  const [showUpdate, setShowUpdate] = useState(false)
  const [showFeedback, setShowFeedback] = useState(false)
  const [foundUpdate, setFoundUpdate] = useState(null)
  useAutoUpdateCheck((l) => { setFoundUpdate(l); setShowUpdate(true) })
  const ver = currentVersion()

  useEffect(() => {
    if (localStorage.getItem('subsidi-dark') === 'true') { setDark(true); document.documentElement.classList.add('dark') }
  }, [])
  const toggleDark = () => {
    const g = !dark
    setDark(g)
    document.documentElement.classList.toggle('dark', g)
    localStorage.setItem('subsidi-dark', String(g))
    window.AndroidBridge?.setDark?.(g)
  }

  const refresh = async (force = false) => {
    setRefreshing(true)
    try {
      const C = (await fetchRaw(force)).find((F) => F.series_type === 'level')
      if (C) {
        const F = readManual()
        if (F && F.date >= C.date) {
          if (F.ron95 != null) setRon95(F.ron95)
          if (F.diesel != null) { setDiesel(F.diesel); setBudiDieselMarket(F.diesel) }
          if (F.euro5 != null) setEuro5(F.euro5)
          setPeriod(rangeMonth(F.date)); setSrcDate(F.date)
        } else {
          if (C.ron95 != null) setRon95(C.ron95)
          if (C.diesel != null) { setDiesel(C.diesel); setBudiDieselMarket(C.diesel) }
          if (C.ron95_skps != null) setFleetRon95(C.ron95_skps)
          if (C.diesel_skds != null) setFleetDiesel(C.diesel_skds)
          if (C.ron95_budi95 != null) setBudi95(C.ron95_budi95)
          setEuro5(C.diesel + 0.2)
          setPeriod(rangeMonth(C.date)); setSrcDate(C.date)
        }
      }
    } catch {}
    setRefreshing(false)
  }

  useEffect(() => {
    refresh()
    return scheduleSlots(() => refresh(true))
  }, [])

  const pickTab = (id) => {
    setTab(id)
    if (id === 'skds1') setInfo('skds1')
    if (id === 'enelayan') setInfo('enelayan')
  }

  const iconBtn = 'w-8 h-8 shrink-0 rounded-xl bg-secondary flex items-center justify-center hover:bg-primary/10 transition-colors'

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PricePopup />
      <InfoModal open={info === 'skds1'} onClose={() => setInfo(null)} title="Cash Card (SKDS 1.0)" Icon={Layers}>
        <p className="text-xs font-bold text-foreground mb-2">Senarai 10 Jenis Kenderaan SKDS 1.0</p>
        <ul className="text-xs text-muted-foreground space-y-1.5 mb-4 list-disc pl-4">
          <li>Bas Sekolah</li><li>Bas Ekspres</li><li>Bas Henti-Henti</li><li>Bas Mini</li>
          <li>Bas Pengantara (Interim/Feeder)</li><li>Teksi / Kereta Sewa</li><li>Van Mayat / Lori Mayat</li><li>Ambulans / Bomba</li>
        </ul>
        <p className="text-xs font-bold text-foreground mb-2">Syarat Kelayakan Tambahan</p>
        <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4">
          <li>Kenderaan wajib berdaftar secara sah di Malaysia.</li>
          <li>Berdaftar dan dikawal selia di bawah Agensi Pengangkutan Awam Darat (APAD) atau Lembaga Pelesenan Kenderaan Perdagangan (LPKP).</li>
          <li>Mempunyai lesen kenderaan (cukai jalan) yang aktif dan sah.</li>
        </ul>
      </InfoModal>
      <InfoModal open={info === 'enelayan'} onClose={() => setInfo(null)} title="e-Nelayan" Icon={Ship}>
        <p className="text-xs font-bold text-foreground mb-3">Jenis Subsidi Bahan Api eNelayan</p>
        <div className="space-y-3">
          <div>
            <p className="text-xs font-semibold text-primary mb-1">Subsidi Diesel:</p>
            <p className="text-xs text-muted-foreground leading-relaxed">Diberikan kepada nelayan yang menggunakan bot atau vesel enjin diesel yang layak di Zon A, B, dan C.</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-primary mb-1">Subsidi Petrol:</p>
            <p className="text-xs text-muted-foreground leading-relaxed">Diberikan kepada nelayan yang menggunakan bot fiber atau enjin pam yang menggunakan petrol mengikut kuota yang ditetapkan.</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-primary mb-1">Kadar Harga:</p>
            <p className="text-xs text-muted-foreground leading-relaxed">Kedua-dua bahan api ini disubsidikan pada harga tetap RM1.65 seliter mengikut kuota bulanan individu.</p>
          </div>
        </div>
      </InfoModal>
      <HistoryModal open={showHistory} onClose={() => setShowHistory(false)} />
      <StationsModal open={showStations} onClose={() => setShowStations(false)} />
      <WebUpdatePrompt />
      <FeedbackModal open={showFeedback} onClose={() => setShowFeedback(false)} />
      <UpdateModal open={showUpdate} preset={foundUpdate} onClose={() => { setShowUpdate(false); setFoundUpdate(null) }} />

      <div className="flex-1 max-w-md mx-auto w-full px-4 pt-6 pb-36">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 shrink-0 rounded-xl bg-primary flex items-center justify-center shadow-md"><Fuel className="w-5 h-5 text-primary-foreground" /></div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">SUBSIDI</h1>
              <p className="text-xs text-muted-foreground">Kalkulator Subsidi Bahan Api</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => setShowStations(true)} className={iconBtn} title="Stesen Berdekatan"><MapPin className="w-4 h-4 text-muted-foreground" /></button>
            <button onClick={() => setShowHistory(true)} className={iconBtn} title="Rekod Harga"><History className="w-4 h-4 text-muted-foreground" /></button>
            <button onClick={() => shareApp('SUBSIDI - Kalkulator Subsidi Bahan Api')} className={iconBtn} title="Kongsi"><Share2 className="w-4 h-4 text-muted-foreground" /></button>
            <button onClick={toggleDark} className={iconBtn} title={dark ? 'Mod Cerah' : 'Mod Gelap'}>
              {dark ? <Sun className="w-4 h-4 text-yellow-500" /> : <Moon className="w-4 h-4 text-muted-foreground" />}
            </button>
            <button onClick={() => setShowFeedback(true)} className={iconBtn} title="Feedback"><MessageSquareHeart className="w-4 h-4 text-muted-foreground" /></button>
          </div>
        </div>

        <div className="rounded-2xl bg-primary/10 border border-primary/20 p-4 mb-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <p className="text-xs font-semibold text-primary uppercase tracking-wider">Harga Pasaran Semasa</p>
              {refreshing && <RefreshCw className="w-3 h-3 text-primary animate-spin" />}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => refresh(true)} title="Refresh harga" className="text-[9px] text-primary/70 hover:text-primary underline underline-offset-2">Kemaskini</button>
              <EditableText value={period} onChange={setPeriod} />
            </div>
          </div>
          <p className="text-[9px] text-muted-foreground uppercase tracking-wider mb-1.5 font-semibold">Harga Tanpa Subsidi</p>
          <div className="grid grid-cols-2 gap-2 mb-3">
            <PriceTile label="RON95" sublabel="Harga Pasaran" value={ron95} onChange={setRon95} dotColor="bg-yellow-400" />
            <PriceTile label="Bio Diesel" sublabel="Harga Pasaran" value={diesel} onChange={setDiesel} dotColor="bg-gray-900" />
          </div>
          <p className="text-[9px] text-muted-foreground uppercase tracking-wider mb-1.5 font-semibold">Harga Fleet / Cash Card</p>
          <div className="grid grid-cols-2 gap-2">
            <PriceTile label="Petrol RON95" sublabel="Fleet Subsidi" value={fleetRon95} onChange={setFleetRon95} accent dotColor="bg-yellow-400" />
            <PriceTile label="Bio Diesel" sublabel="Fleet Subsidi" value={fleetDiesel} onChange={setFleetDiesel} accent dotColor="bg-gray-900" />
          </div>
          {srcDate && <p className="text-[8px] text-muted-foreground/60 mt-2 text-right">Sumber: data.gov.my • {srcDate}</p>}
        </div>

        <div className="space-y-4">
          {tab === 'budi95' && (
            <div className="flex gap-3">
              <div className="flex-1 min-w-0"><BudiCard key="budi-madani" title="BUDI Madani" subsidyPrice={budi95} marketPrice={ron95} badgeColor="bg-primary" compact /></div>
              <div className="flex-1 min-w-0"><BudiCard key="budi-diesel" title="BUDI Diesel" subsidyPrice={budiDiesel} marketPrice={budiDieselMarket} badgeColor="bg-stone-500" compact /></div>
            </div>
          )}
          {tab === 'diesel' && (
            <div className="space-y-4">
              <CashCardSection ron95Market={ron95} dieselMarket={diesel} fleetRon95={fleetRon95} fleetDiesel={fleetDiesel} title="Cash Card (SKDS 2.0)" />
              <FullAmountSection ron95Market={ron95} dieselMarket={diesel} fleetRon95={fleetRon95} fleetDiesel={fleetDiesel} />
            </div>
          )}
          {tab === 'skds1' && (
            <div className="space-y-4">
              <CashCardSection ron95Market={ron95} dieselMarket={diesel} fleetRon95={2.05} fleetDiesel={1.88} title="Cash Card (SKDS 1.0)" />
              <FullAmountSection ron95Market={ron95} dieselMarket={diesel} fleetRon95={2.05} fleetDiesel={1.88} />
            </div>
          )}
          {tab === 'enelayan' && (
            <div className="space-y-4">
              <CashCardSection ron95Market={ron95} dieselMarket={diesel} fleetRon95={1.65} fleetDiesel={1.65} title="Cash Card (e-Nelayan)" />
              <FullAmountSection ron95Market={ron95} dieselMarket={diesel} fleetRon95={1.65} fleetDiesel={1.65} />
            </div>
          )}
        </div>
        <p className="text-center text-xs text-muted-foreground mt-8">Created By Abang Mie BHP 2026</p>
        <div className="flex flex-col items-center gap-1.5 mt-3">
          {isApk() ? (
            <>
              <button onClick={() => { setFoundUpdate(null); setShowUpdate(true) }} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-secondary hover:bg-primary/10 hover:text-primary text-muted-foreground text-xs font-semibold transition-colors">
                <RefreshCw className="w-3.5 h-3.5" />Check for update
              </button>
              {ver?.name && <p className="text-[9px] text-muted-foreground/60">Versi v{ver.name}</p>}
            </>
          ) : (
            <button onClick={() => openExternal(RELEASES_PAGE)} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-secondary hover:bg-primary/10 hover:text-primary text-muted-foreground text-xs font-semibold transition-colors">
              <Download className="w-3.5 h-3.5" />Muat Turun APK Android
            </button>
          )}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-50" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="max-w-md mx-auto">
          <div className="mx-4 mb-4 bg-card rounded-2xl shadow-xl border border-border flex overflow-hidden">
            {TABS.map(({ id, label, Icon }) => {
              const active = tab === id
              return (
                <button key={id} onClick={() => pickTab(id)} className={`flex-1 flex flex-col items-center gap-1 py-3.5 transition-all duration-200 ${active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}>
                  <Icon className="w-5 h-5" />
                  <span className="text-[9px] font-semibold leading-tight text-center">{label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
