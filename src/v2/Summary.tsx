import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../state/session'
import { useRecords } from '../app/recordsContext'
import { deriveMeds } from '../app/derive'
import { useMedArchive } from '../app/medArchive'
import { useMetrics, valueText } from './data'

export function V2Summary() {
  const navigate = useNavigate()
  const { activePerson } = useSession()
  const { records } = useRecords()
  const { isArchived } = useMedArchive()
  const metrics = useMetrics()
  const [msg, setMsg] = useState<string | null>(null)
  const meds = deriveMeds(records).filter((m) => !isArchived(m.name))
  const out = metrics.filter((m) => m.out)
  const who = [activePerson?.fullName, activePerson?.ageYears ? `${activePerson.ageYears}` : null, activePerson?.gender].filter(Boolean).join(', ')

  const text = [
    `Health summary: ${who}`,
    out.length ? '\nOutside the healthy range:\n' + out.map((m) => `- ${m.name}: ${valueText(m)} (${m.status}), ${m.group.latest.date}`).join('\n') : '\nNo results outside the healthy range.',
    meds.length ? '\nCurrent medicines:\n' + meds.map((m) => `- ${m.name}${m.dose ? ` ${m.dose}` : ''}${m.frequency ? `, ${m.frequency}` : ''}`).join('\n') : '',
  ].join('\n')

  const share = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: `Health summary: ${activePerson?.fullName ?? ''}`, text }); return }
      await navigator.clipboard.writeText(text)
      setMsg('Summary copied. Paste it into a message to family or the doctor.')
    } catch { setMsg('Could not share. Use Print instead.') }
  }

  return (
    <div className="stack">
      <h1>Summary</h1>
      <div className="card"><strong>{activePerson?.fullName}</strong><div className="mut">{[activePerson?.ageYears ? `${activePerson.ageYears} years` : null, activePerson?.gender].filter(Boolean).join(' · ')}</div></div>

      <section className="stack" aria-labelledby="s1">
        <h2 className="h2" id="s1">Outside the healthy range</h2>
        {out.length === 0 ? <p className="mut">Everything is in range.</p> : out.map((m) => (
          <button key={m.key} className="mc" onClick={() => navigate(`/v2/trend/${m.key}`)}>
            <div className="row"><strong>{m.name}</strong><span className="chip warn">▲ {m.status}</span></div>
            <div>{valueText(m)} <span className="mut">· {m.group.latest.date}</span></div>
          </button>
        ))}
      </section>

      <section className="stack" aria-labelledby="s2">
        <h2 className="h2" id="s2">Current medicines</h2>
        {meds.length === 0 ? <p className="mut">None added yet.</p> : meds.map((m) => (
          <div key={m.name} className="card"><strong>{m.name}</strong><div className="mut" style={{ fontSize: 14 }}>{[m.dose, m.frequency].filter(Boolean).join(' · ')}</div></div>
        ))}
      </section>

      {activePerson?.notes && <section className="card"><h2 className="h2">History and notes</h2><p>{activePerson.notes}</p></section>}

      <button className="btn full" onClick={share}>Share summary</button>
      <button className="btn sec full" onClick={() => window.print()}>Print</button>
      {msg && <p className="chip info" role="status">{msg}</p>}
    </div>
  )
}
