import { useNavigate, useParams } from 'react-router-dom'
import { useSession } from '../state/session'
import { describeMeasure } from '../app/measureInfo'
import { useRecords } from '../app/recordsContext'
import { fmtDMY } from '../app/derive'
import { useMetrics, valueText } from './data'
import { bounds, guidance } from './ranges'
import { StatusChip } from './Home'

const W = 360, H = 250, PL = 40, PR = 16, PT = 24, PB = 40

export function V2Trend() {
  const { key = '' } = useParams()
  const navigate = useNavigate()
  const { activePerson } = useSession()
  const { byId } = useRecords()
  const metrics = useMetrics()
  const m = metrics.find((x) => x.key === key)
  if (!m) return <div className="stack"><button className="lnk" onClick={() => navigate('/v2/home')}>← Back</button><p>That test was not found.</p></div>

  // One point per day (the first listed reading that day), so same-day results never stack on top of each other.
  // Every reading is still listed under "All readings" below.
  const seenDay = new Set<string>()
  const pts = m.group.readings
    .filter((r) => r.num != null)
    .filter((r) => { const d = fmtDMY(r.time); if (seenDay.has(d)) return false; seenDay.add(d); return true })
    .sort((a, b) => a.time - b.time) as (typeof m.group.readings[number] & { num: number })[]
  const { low, high } = bounds(m.name, activePerson)
  const vals = pts.map((p) => p.num)
  let lo = Math.min(...vals), hi = Math.max(...vals)
  if (low != null) lo = Math.min(lo, low)
  if (high != null) hi = Math.max(hi, high)
  const pad = (hi - lo || Math.abs(hi) * 0.2 || 1) * 0.24
  lo -= pad; hi += pad
  const t0 = pts[0]?.time ?? 0, t1 = pts[pts.length - 1]?.time ?? 1
  const x = (t: number) => PL + (t1 === t0 ? (W - PL - PR) / 2 : ((t - t0) / (t1 - t0)) * (W - PL - PR))
  const y = (v: number) => PT + (1 - (v - lo) / (hi - lo)) * (H - PT - PB)
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.time).toFixed(1)} ${y(p.num).toFixed(1)}`).join(' ')
  const bandTop = y(high ?? hi), bandBottom = y(low ?? lo)
  const latest = pts[pts.length - 1]
  /** Keep a label only if it is at least `gap` px from the previous kept one; the last point always wins. */
  const pick = (gap: number, extra?: (i: number) => boolean) => {
    const keep = new Set<number>()
    let lastX = -Infinity
    pts.forEach((p, i) => {
      const px = x(p.time)
      if (px - lastX >= gap || (extra?.(i) && px - lastX >= gap * 0.6)) { keep.add(i); lastX = px }
    })
    const li = pts.length - 1
    if (!keep.has(li)) {
      for (const k of [...keep].reverse()) { if (x(pts[li].time) - x(pts[k].time) < gap) keep.delete(k); else break }
      keep.add(li)
    }
    return keep
  }
  const valueIdx = pick(34)
  const dateIdx = pick(52)
  const note = describeMeasure(m.name, m.group.latest.value, m.range)
  const reportSummary = byId(m.group.latest.recordId)?.explanation
  const first = pts[0], dir = pts.length > 1 && latest && first ? (latest.num > first.num ? 'up' : latest.num < first.num ? 'down' : 'flat') : null

  return (
    <div className="stack">
      <button className="lnk" onClick={() => navigate('/v2/home')}>← All trends</button>
      <div className="row"><h1 style={{ fontSize: 24 }}>{m.name}</h1><StatusChip m={m} /></div>
      <p style={{ fontSize: 28, fontWeight: 800 }}>{valueText(m)}</p>
      {m.range && <p className="mut" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{(low != null || high != null) && <span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: 3, background: '#DDEFEE', border: '1px solid #8FB3B3', flex: 'none' }} />}{m.range.label}</p>}

      {pts.length >= 2 ? (
        <div className="card" style={{ padding: 8 }}>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${m.name} over time. Latest ${valueText(m)}. Trend ${dir}.`}>
            {(low != null || high != null) && <rect className="band" x={PL} y={Math.min(bandTop, bandBottom)} width={W - PL - PR} height={Math.abs(bandBottom - bandTop)} />}
            <line x1={PL} x2={W - PR} y1={H - PB} y2={H - PB} stroke="#B9B3A6" />
            <path d={path} fill="none" stroke="#1D5FA8" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            {pts.map((p, i) => (
              <g key={i}>
                <circle cx={x(p.time)} cy={y(p.num)} r={i === pts.length - 1 ? 5 : 3} fill="#1D5FA8" />
                {i === pts.length - 1 && <circle cx={x(p.time)} cy={y(p.num)} r="9" fill="none" stroke={m.out ? '#B45F06' : '#0E5A64'} strokeWidth="2.5" />}
                {valueIdx.has(i) && <text x={Math.min(W - PR - 8, Math.max(PL + 8, x(p.time)))} y={y(p.num) - 13} textAnchor="middle" fontSize="12" fontWeight="700" fill="#14262B" stroke="#fff" strokeWidth="3" paintOrder="stroke">{p.num}</text>}
                {dateIdx.has(i) && <text x={Math.min(W - PR, Math.max(PL, x(p.time)))} y={H - PB + 16} textAnchor={i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle'} fontSize="11" fill="#4F6368">{fmtDMY(p.time).slice(0, 5)}</text>}
                {dateIdx.has(i) && (i === 0 || i === pts.length - 1) && <text x={Math.min(W - PR, Math.max(PL, x(p.time)))} y={H - PB + 30} textAnchor={i === 0 ? 'start' : 'end'} fontSize="10" fill="#4F6368">{new Date(p.time).getFullYear()}</text>}
              </g>
            ))}
          </svg>
        </div>
      ) : (
        <div className="card"><p>One reading so far. Add another report to see how this changes over time.</p></div>
      )}

      <section className="card stack">
        <h2 className="h2">What this means</h2>
        <p>{note ?? 'This is a result from the report. Ask the doctor what it means for this patient.'}</p>
        {dir && <p className="mut">Across {pts.length} test dates the value went {dir === 'flat' ? 'nowhere (unchanged)' : dir}.</p>}
      </section>

      {m.out && (
        <section className="card stack">
          <h2 className="h2">What you can do</h2>
          <p>{guidance(m.name, m.range?.status === 'above' || m.range?.status === 'below' ? m.range.status : undefined)}</p>
        </section>
      )}

      {(reportSummary || activePerson?.notes) && (
        <section className="card stack">
          <h2 className="h2">Doctor’s notes</h2>
          {reportSummary && <p>{reportSummary}</p>}
          {activePerson?.notes && <p className="mut">{activePerson.notes}</p>}
        </section>
      )}

      <section aria-labelledby="hist">
        <h2 className="h2" id="hist" style={{ marginBottom: 8 }}>All readings</h2>
        <div className="card" style={{ padding: 0 }}>
          {m.group.readings.map((r, i) => (
            <button key={i} className="lnk" style={{ width: '100%', display: 'flex', justifyContent: 'space-between', padding: '12px 16px', borderBottom: i < m.group.readings.length - 1 ? '1px solid var(--line)' : 0, borderRadius: 0, color: 'var(--ink)', fontWeight: 500 }} onClick={() => navigate(`/app/record/${r.recordId}`)}>
              <span>{r.date}</span><strong>{r.value}{r.unit && !r.value.includes(r.unit) ? ` ${r.unit}` : ''}</strong>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
