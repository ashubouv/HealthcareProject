import { useEffect, useMemo, useState } from 'react'
import { useRecords } from '../app/recordsContext'
import { useSession } from '../state/session'
import { deriveMeds, type MedRow } from '../app/derive'
import { parseSchedule, SLOTS, SLOT_LABEL, type Slot } from '../app/medSchedule'
import { medKey, useMedArchive } from '../app/medArchive'
import { today } from './data'

interface Dose { id: string; med: MedRow; slot: Slot }

export function V2Meds() {
  const { records, loading } = useRecords()
  const { activePerson } = useSession()
  const { isArchived } = useMedArchive()
  const storeKey = `v2_doses_${activePerson?.id ?? 'x'}_${today()}`
  const [done, setDone] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem(storeKey) ?? '[]') as string[]) } catch { return new Set() }
  })
  useEffect(() => {
    try { localStorage.setItem(storeKey, JSON.stringify([...done])) } catch { /* best-effort */ }
  }, [done, storeKey])

  const meds = useMemo(() => deriveMeds(records).filter((m) => !isArchived(m.name)), [records, isArchived])
  const { doses, other } = useMemo(() => {
    const doses: Dose[] = []
    const other: { med: MedRow; note: string }[] = []
    for (const med of meds) {
      const s = parseSchedule(med.frequency)
      if (s.asNeeded) other.push({ med, note: 'Only when needed' })
      else if (s.weekly) other.push({ med, note: med.frequency ?? 'Weekly' })
      else for (const slot of s.slots) doses.push({ id: `${medKey(med.name)}|${slot}`, med, slot })
    }
    return { doses, other }
  }, [meds])

  if (loading) return <p className="mut">Loading…</p>
  const total = doses.length
  const taken = doses.filter((d) => done.has(d.id)).length
  const toggle = (id: string) => setDone((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n })

  return (
    <div className="stack">
      <h1>Today’s medicines</h1>
      {meds.length === 0 ? (
        <div className="card"><p>No medicines yet. Add a prescription and its medicines will appear here.</p></div>
      ) : (
        <>
          {total > 0 && (
            <div className="card stack">
              <div className="row"><strong>{taken} of {total} doses taken</strong><span className="mut">{Math.round((taken / total) * 100)}%</span></div>
              <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={taken} aria-label="Doses taken today"><i style={{ width: `${(taken / total) * 100}%` }} /></div>
            </div>
          )}
          {SLOTS.map((slot) => {
            const list = doses.filter((d) => d.slot === slot)
            if (list.length === 0) return null
            return (
              <section key={slot} aria-label={SLOT_LABEL[slot]}>
                <h2 className="h2" style={{ marginBottom: 8 }}>{SLOT_LABEL[slot]}</h2>
                <div className="stack">
                  {list.map((d) => {
                    const on = done.has(d.id)
                    return (
                      <button key={d.id} className="mc" role="checkbox" aria-checked={on} onClick={() => toggle(d.id)}>
                        <div className="row" style={{ justifyContent: 'flex-start' }}>
                          <span className={`check ${on ? 'on' : ''}`} aria-hidden="true">{on ? '✓' : ''}</span>
                          <div><strong style={{ textDecoration: on ? 'line-through' : 'none' }}>{d.med.name}</strong><div className="mut" style={{ fontSize: 14 }}>{d.med.dose ?? 'Dose not listed'}</div></div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </section>
            )
          })}
          {other.length > 0 && (
            <section aria-label="Other medicines">
              <h2 className="h2" style={{ marginBottom: 8 }}>Other</h2>
              <div className="stack">
                {other.map(({ med, note }) => (
                  <div key={med.name} className="card"><strong>{med.name}</strong><div className="mut" style={{ fontSize: 14 }}>{[med.dose, note].filter(Boolean).join(' · ')}</div></div>
                ))}
              </div>
            </section>
          )}
          <p className="mut" style={{ fontSize: 14 }}>Medicines come from the prescriptions you added. Never change a dose without asking the doctor. Ticks reset each day.</p>
        </>
      )}
    </div>
  )
}
