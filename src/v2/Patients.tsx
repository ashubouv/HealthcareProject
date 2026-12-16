import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api, ApiError, type Person } from '../api/client'
import { useSession } from '../state/session'

export function V2Patients() {
  const navigate = useNavigate()
  const { state } = useLocation() as { state: { welcome?: 'new' | 'back' } | null }
  const { persons, activePerson, setActivePerson } = useSession()
  return (
    <div className="stack">
      {state?.welcome === 'back' && <p className="chip ok" role="status">✓ Welcome back. We found your account.</p>}
      {state?.welcome === 'new' && <p className="chip info" role="status">Your account is ready.</p>}
      <h1>Who is this for?</h1>
      <div className="stack">
        {persons.map((p) => (
          <button key={p.id} className="mc" onClick={() => { setActivePerson(p.id); navigate('/v2/home') }} aria-current={activePerson?.id === p.id}>
            <div className="row">
              <div>
                <div style={{ fontWeight: 700, fontSize: 18 }}>{p.fullName}</div>
                <div className="mut" style={{ fontSize: 14 }}>{[p.ageYears ? `${p.ageYears} years` : null, p.gender, p.relationship === 'self' ? 'You' : null].filter(Boolean).join(' · ')}</div>
              </div>
              {activePerson?.id === p.id && <span className="chip ok">✓ Selected</span>}
            </div>
          </button>
        ))}
        <button className="mc" style={{ borderStyle: 'dashed', textAlign: 'center', color: 'var(--teal)', fontWeight: 700 }} onClick={() => navigate('/v2/patients/new')}>+ Add a patient</button>
      </div>
    </div>
  )
}

export function V2AddPatient() {
  const navigate = useNavigate()
  const { persons, addPerson, setActivePerson, completeOnboarding, setProxyChoice } = useSession()
  const [name, setName] = useState('')
  const [age, setAge] = useState('')
  const [gender, setGender] = useState<string | null>(null)
  const [mine, setMine] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const save = async () => {
    if (!name.trim() || busy) return
    setBusy(true)
    setError(null)
    try {
      const proxy = mine ? 'self' : 'caretaker'
      const person: Person = await api.createPerson({
        fullName: name.trim(),
        ageYears: age ? Number(age) : undefined,
        relationship: mine ? 'self' : 'dependent',
        proxyChoice: proxy,
        gender: gender ?? undefined,
      })
      addPerson(person)
      setProxyChoice(proxy)
      setActivePerson(person.id)
      completeOnboarding()
      navigate('/v2/home', { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save. Try again.')
      setBusy(false)
    }
  }

  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); void save() }}>
      {persons.length > 0 && <button type="button" className="lnk" onClick={() => navigate('/v2/patients')}>← Back</button>}
      <h1>Add a patient</h1>
      <div>
        <label className="lbl" htmlFor="pn">Full name</label>
        <input id="pn" className="inp" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
      </div>
      <div>
        <label className="lbl" htmlFor="pa">Age</label>
        <input id="pa" className="inp" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, '').slice(0, 3))} />
      </div>
      <div>
        <span className="lbl" id="pg">Sex (used for the right healthy ranges)</span>
        <div role="group" aria-labelledby="pg" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['Female', 'Male', 'Other'].map((g) => (
            <button key={g} type="button" className={`seg ${gender === g ? 'on' : ''}`} aria-pressed={gender === g} onClick={() => setGender(g)}>{g}</button>
          ))}
        </div>
      </div>
      <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: 44 }}>
        <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} style={{ width: 22, height: 22 }} /> These are my own records
      </label>
      {error && <p className="err" role="alert">{error}</p>}
      <button className="btn full" type="submit" disabled={!name.trim() || busy}>{busy ? 'Saving…' : 'Add patient'}</button>
    </form>
  )
}
