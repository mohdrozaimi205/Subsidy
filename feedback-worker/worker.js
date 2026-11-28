// Cloudflare Worker: terima feedback dari app Subsidy dan cipta Issue dalam repo GitHub.
// Rahsia yang perlu ditetapkan di Cloudflare: GITHUB_TOKEN (fine-grained token, Issues: Read & write)
const REPO = 'mohdrozaimi205/Subsidy-Feedback'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...CORS } })

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS })
    if (request.method !== 'POST') return json({ ok: true, info: 'Subsidy feedback relay' })

    let d
    try { d = await request.json() } catch { return json({ ok: false, error: 'bad json' }, 400) }
    if (d.website) return json({ ok: true }) // perangkap bot

    const rating = Math.max(0, Math.min(5, parseInt(d.rating, 10) || 0))
    const message = String(d.message || '').trim().slice(0, 3000)
    const name = String(d.name || '').trim().slice(0, 60)
    if (!rating && !message) return json({ ok: false, error: 'kosong' }, 400)

    const stars = rating ? '★'.repeat(rating) + '☆'.repeat(5 - rating) : 'Tiada rating'
    const short = message ? message.replace(/\s+/g, ' ').slice(0, 60) : 'Rating sahaja'
    const title = `${stars} ${rating ? `(${rating}/5)` : ''} — ${short}`.trim()
    const ip = request.headers.get('CF-Connecting-IP') || ''
    const country = request.cf?.country || ''
    const body = [
      `### Rating\n${stars}${rating ? ` (${rating}/5)` : ''}`,
      `### Cadangan / Komen\n${message || '_Tiada_'}`,
      `### Maklumat`,
      `| | |\n|---|---|`,
      `| Nama | ${name || '_Tanpa nama_'} |`,
      `| Platform | ${String(d.platform || '-').slice(0, 20)} |`,
      `| Versi app | ${String(d.version || '-').slice(0, 20)} |`,
      `| Negara | ${country || '-'} |`,
      `| Masa | ${new Date().toLocaleString('ms-MY', { timeZone: 'Asia/Kuala_Lumpur' })} |`,
      `\n<sub>Peranti: ${String(d.ua || '').slice(0, 160)} • ref ${ip ? ip.split('.').slice(0, 2).join('.') + '.x.x' : '-'}</sub>`,
    ].join('\n')

    const res = await fetch(`https://api.github.com/repos/${REPO}/issues`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'subsidy-feedback-worker',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title, body }),
    })
    if (!res.ok) return json({ ok: false, error: 'github ' + res.status }, 502)
    return json({ ok: true })
  },
}
