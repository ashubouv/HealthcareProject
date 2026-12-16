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
  const questions = [
    ...out.slice(0, 5).map((m) => `${m.name} was ${valueText(m)} (${m.status.toLowerCase()}). What does this mean, and do we need to act?`),
    ...(meds.length ? ['Are all of these medicines still needed at these doses?'] : []),
    'Is there a test that should be repeated before the next visit?',
  ]
  const who = [activePerson?.fullName, activePerson?.ageYears ? `${activePerson.ageYears}` : null, activePerson?.gender].filter(Boolean).join(', ')

  const text = [
    `Health summary: ${who}`,
    out.length ? '\nNeeds the doctor’s attention:\n' + out.map((m) => `- ${m.name}: ${valueText(m)} (${m.status}), ${m.group.latest.date}`).join('\n') : '\nNo results outside the healthy range.',
    meds.length ? '\nCurrent medicines:\n' + meds.map((m) => `- ${m.name}${m.dose ? ` ${m.dose}` : ''}${m.frequency ? `, ${m.frequency}` : ''}`).join('\n') : '',
    '\nQuestions to ask:\n' + questions.map((q) => `- ${q}`).join('\n'),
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
      <h1>Doctor summary</h1>
      <div className="card"><strong>{activePerson?.fullName}</strong><div className="mut">{who}</div></div>

      <section className="stack" aria-labelledby="s1">
        <h2 className="h2" id="s1">Needs the doctor’s attention</h2>
        {out.length === 0 ? <p className="mut">Nothing is outside the healthy range.</p> : out.map((m) => (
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

      <section className="stack" aria-labelledby="s3">
        <h2 className="h2" id="s3">Questions to ask</h2>
        <ol style={{ margin: 0, paddingLeft: 20 }}>{questions.map((q, i) => <li key={i} style={{ marginBottom: 8 }}>{q}</li>)}</ol>
      </section>

      {activePerson?.notes && <section className="card"><h2 className="h2">History and notes</h2><p>{activePerson.notes}</p></section>}

      <button className="btn full" onClick={share}>Share summary</button>
      <button className="btn sec full" onClick={() => window.print()}>Print</button>
      {msg && <p className="chip info" role="status">{msg}</p>}
    </div>
  )
}
