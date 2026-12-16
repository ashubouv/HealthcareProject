import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../state/session'
import { useRecords } from '../app/recordsContext'
import { useMetrics, valueText, type Metric } from './data'
import { guidance } from './ranges'

export function StatusChip({ m }: { m: Metric }) {
  return m.out ? <span className="chip warn">▲ {m.status}</span> : <span className="chip ok">✓ {m.status}</span>
}

export function V2Home() {
  const navigate = useNavigate()
  const { activePerson } = useSession()
  const { records, loading } = useRecords()
  const metrics = useMetrics()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Set<string>>(new Set())
  const toggle = (c: string) => setOpen((p) => { const n = new Set(p); if (n.has(c)) n.delete(c); else n.add(c); return n })

  if (loading) return <p className="mut">Loading…</p>

  if (records.length === 0 || metrics.length === 0) {
    return (
      <div className="stack">
        <h1>{activePerson?.fullName}</h1>
        <div className="card stack" style={{ textAlign: 'center', padding: 24 }}>
          <h2 className="h2">No reports yet</h2>
          <p className="mut">Add a lab report and we will read it and start the trend for each test.</p>
          <button className="btn full" onClick={() => navigate('/v2/add')}>Add the first report</button>
        </div>
      </div>
    )
  }

  const attention = metrics.filter((m) => m.out).slice(0, 3)
  const outCount = metrics.filter((m) => m.out).length
  const byCat = new Map<string, Metric[]>()
  const needle = q.trim().toLowerCase()
  for (const m of metrics) {
    if (needle && !`${m.name} ${m.category}`.toLowerCase().includes(needle)) continue
    byCat.set(m.category, [...(byCat.get(m.category) ?? []), m])
  }
  const cats = [...byCat.entries()]

  return (
    <div className="stack">
      <div>
        <h1>{activePerson?.fullName}</h1>
        <p className="mut">{metrics.length} tests tracked · {outCount === 0 ? 'everything in range' : `${outCount} outside the healthy range`}</p>
      </div>

      {attention.length > 0 && (
        <section aria-labelledby="needs">
          <h2 className="h2" id="needs" style={{ marginBottom: 4 }}>Needs attention</h2>
          <p className="mut" style={{ fontSize: 14, marginBottom: 10 }}>{guidance('', undefined)}</p>
          <div className="stack">
            {attention.map((m) => (
              <button key={m.key} className="mc" style={{ borderColor: '#F0C99A' }} onClick={() => navigate(`/v2/trend/${m.key}`)}>
                <div className="row"><strong>{m.name}</strong><StatusChip m={m} /></div>
                <div style={{ fontSize: 20, fontWeight: 700, margin: '4px 0' }}>{valueText(m)}</div>
              </button>
            ))}
            {outCount > attention.length && <p className="mut" style={{ fontSize: 14 }}>{outCount - attention.length} more outside the range are listed under All trends.</p>}
          </div>
        </section>
      )}

      <section aria-labelledby="all">
        <h2 className="h2" id="all" style={{ marginBottom: 10 }}>All trends</h2>
        <input className="inp" type="search" aria-label="Search tests" placeholder="Search tests, like sugar or kidney" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 12 }} />
        {cats.length === 0 && <p className="mut">No tests match “{q}”.</p>}
        <div className="stack">
          {cats.map(([cat, items]) => {
            const isOpen = !!q.trim() || open.has(cat)
            const bad = items.filter((m) => m.out).length
            return (
              <div key={cat} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <button className="lnk" aria-expanded={isOpen} onClick={() => toggle(cat)} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '14px 16px', minHeight: 56, borderRadius: 0, color: 'var(--ink)' }}>
                  <span style={{ textAlign: 'left' }}><strong>{cat}</strong> <span className="mut" style={{ fontWeight: 500 }}>· {items.length}</span></span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {bad > 0 ? <span className="chip warn">▲ {bad}</span> : <span className="chip ok">✓</span>}
                    <span aria-hidden="true" style={{ transform: isOpen ? 'rotate(90deg)' : 'none', transition: 'transform .15s' }}>›</span>
                  </span>
                </button>
                {isOpen && items.map((m) => (
                  <button key={m.key} className="lnk" onClick={() => navigate(`/v2/trend/${m.key}`)} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '10px 16px', minHeight: 56, borderRadius: 0, borderTop: '1px solid var(--line)', color: 'var(--ink)', fontWeight: 500, textAlign: 'left' }}>
                    <span><strong style={{ fontWeight: 600 }}>{m.name}</strong><span className="mut" style={{ display: 'block', fontSize: 14 }}>{valueText(m)}</span></span>
                    <StatusChip m={m} />
                  </button>
                ))}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
