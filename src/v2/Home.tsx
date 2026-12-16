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
  for (const m of metrics) byCat.set(m.category, [...(byCat.get(m.category) ?? []), m])

  return (
    <div className="stack">
      <div>
        <h1>{activePerson?.fullName}</h1>
        <p className="mut">{metrics.length} tests tracked · {outCount === 0 ? 'everything in range' : `${outCount} outside the healthy range`}</p>
      </div>

      {attention.length > 0 && (
        <section aria-labelledby="needs">
          <h2 className="h2" id="needs" style={{ marginBottom: 10 }}>Needs attention</h2>
          <div className="stack">
            {attention.map((m) => (
              <button key={m.key} className="mc" style={{ borderColor: '#F0C99A' }} onClick={() => navigate(`/v2/trend/${m.key}`)}>
                <div className="row"><strong>{m.name}</strong><StatusChip m={m} /></div>
                <div style={{ fontSize: 20, fontWeight: 700, margin: '4px 0' }}>{valueText(m)}</div>
                <p className="mut" style={{ fontSize: 14 }}>{guidance(m.name, m.range?.status === 'above' || m.range?.status === 'below' ? m.range.status : undefined)}</p>
              </button>
            ))}
            {outCount > attention.length && <p className="mut" style={{ fontSize: 14 }}>{outCount - attention.length} more outside the range are listed under All trends.</p>}
          </div>
        </section>
      )}

      <section aria-labelledby="all">
        <h2 className="h2" id="all" style={{ marginBottom: 10 }}>All trends</h2>
        {[...byCat.entries()].map(([cat, items]) => (
          <div key={cat} style={{ marginBottom: 16 }}>
            <h3 className="mut" style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 6 }}>{cat}</h3>
            <div className="stack">
              {items.map((m) => (
                <button key={m.key} className="mc" onClick={() => navigate(`/v2/trend/${m.key}`)}>
                  <div className="row">
                    <div><strong>{m.name}</strong><div className="mut" style={{ fontSize: 14 }}>{valueText(m)} · {m.group.latest.date}</div></div>
                    <StatusChip m={m} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  )
}
