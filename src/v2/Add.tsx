import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, type Extracted } from '../api/client'
import { useSession } from '../state/session'
import { useRecords } from '../app/recordsContext'
import { prepareUpload } from '../app/prepareUpload'

type Phase = 'choose' | 'reading' | 'review' | 'saving'

export function V2Add() {
  const navigate = useNavigate()
  const { activePerson } = useSession()
  const { refresh } = useRecords()
  const cam = useRef<HTMLInputElement>(null)
  const pick = useRef<HTMLInputElement>(null)
  const [phase, setPhase] = useState<Phase>('choose')
  const [ex, setEx] = useState<Extracted | null>(null)
  const [meta, setMeta] = useState<{ filename: string | null; documentId: string | null }>({ filename: null, documentId: null })
  const [error, setError] = useState<string | null>(null)

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (f.size === 0) { setError('That file came through empty. Pick it or take the photo again.'); return }
    setError(null); setPhase('reading')
    try {
      const file = await prepareUpload(f)
      let res
      try { res = await api.extractDocument(file) } catch { await new Promise((r) => setTimeout(r, 800)); res = await api.extractDocument(file) }
      setEx(res.extracted); setMeta({ filename: res.sourceFilename, documentId: res.documentId }); setPhase('review')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not read that file.'); setPhase('choose')
    }
  }

  const save = async () => {
    if (!ex) return
    setPhase('saving')
    try {
      await api.saveRecord({
        personId: activePerson?.id ?? null, kind: ex.documentType, title: ex.title, doctor: ex.doctorName,
        hospital: ex.hospital, date: ex.date, sourceFilename: meta.filename, documentId: meta.documentId,
        extracted: ex, explanation: ex.plainLanguageSummary,
      })
      await refresh()
      navigate('/v2/home', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.'); setPhase('review')
    }
  }

  if (phase === 'reading' || phase === 'saving') {
    return (
      <div className="stack" style={{ textAlign: 'center', paddingTop: 48 }} role="status" aria-live="polite">
        <svg className="spin" width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="19" fill="none" stroke="#E3DED3" strokeWidth="5" /><path d="M24 5a19 19 0 0 1 19 19" fill="none" stroke="#0E5A64" strokeWidth="5" strokeLinecap="round" /></svg>
        <h1>{phase === 'reading' ? 'Reading the report' : 'Saving'}</h1>
        <p className="mut">{phase === 'reading' ? 'Finding each test, its value and its date. This takes under a minute.' : 'Adding the results to the trends.'}</p>
      </div>
    )
  }

  if (phase === 'review' && ex) {
    const set = (patch: Partial<Extracted>) => setEx({ ...ex, ...patch })
    return (
      <div className="stack">
        <h1>Check what we found</h1>
        <p className="mut">Fix anything that looks wrong before saving. Remove rows that are not correct.</p>
        <div className="card stack">
          <div><label className="lbl" htmlFor="rt">Report name</label><input id="rt" className="inp" value={ex.title} onChange={(e) => set({ title: e.target.value })} /></div>
          <div><label className="lbl" htmlFor="rd">Date of the report</label><input id="rd" className="inp" value={ex.date ?? ''} placeholder="2026-07-07" onChange={(e) => set({ date: e.target.value || null })} /></div>
          <div><label className="lbl" htmlFor="rdoc">Doctor</label><input id="rdoc" className="inp" value={ex.doctorName ?? ''} onChange={(e) => set({ doctorName: e.target.value || null })} /></div>
        </div>
        <h2 className="h2">{ex.values.length} test result{ex.values.length === 1 ? '' : 's'}</h2>
        <div className="stack">
          {ex.values.map((v, i) => (
            <div key={i} className="card row" style={{ padding: 12 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <input className="inp" aria-label={`Test name ${i + 1}`} value={v.name} onChange={(e) => set({ values: ex.values.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <input className="inp" aria-label={`Value ${i + 1}`} value={v.value} onChange={(e) => set({ values: ex.values.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })} />
                  <input className="inp" aria-label={`Unit ${i + 1}`} value={v.unit ?? ''} onChange={(e) => set({ values: ex.values.map((x, j) => (j === i ? { ...x, unit: e.target.value || null } : x)) })} />
                </div>
              </div>
              <button className="lnk" aria-label={`Remove ${v.name}`} onClick={() => set({ values: ex.values.filter((_, j) => j !== i) })}>Remove</button>
            </div>
          ))}
        </div>
        {ex.medications.length > 0 && (
          <>
            <h2 className="h2">{ex.medications.length} medicine{ex.medications.length === 1 ? '' : 's'}</h2>
            {ex.medications.map((m, i) => (
              <div key={i} className="card row" style={{ padding: 12 }}>
                <div><strong>{m.name}</strong><div className="mut" style={{ fontSize: 14 }}>{[m.dose, m.frequency].filter(Boolean).join(' · ')}</div></div>
                <button className="lnk" aria-label={`Remove ${m.name}`} onClick={() => set({ medications: ex.medications.filter((_, j) => j !== i) })}>Remove</button>
              </div>
            ))}
          </>
        )}
        {error && <p className="err" role="alert">{error}</p>}
        <button className="btn full" onClick={save}>Save to {activePerson?.fullName ?? 'record'}</button>
        <button className="btn sec full" onClick={() => { setEx(null); setPhase('choose') }}>Start over</button>
      </div>
    )
  }

  return (
    <div className="stack">
      <h1>Add a report</h1>
      <p className="mut">For {activePerson?.fullName}. Lay the page flat in good light so every line is readable.</p>
      <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <input ref={pick} type="file" accept="application/pdf,image/*" hidden onChange={onFile} />
      <button className="mc" onClick={() => cam.current?.click()}><strong>Take a photo</strong><div className="mut" style={{ fontSize: 14 }}>Use the camera on this phone</div></button>
      <button className="mc" onClick={() => pick.current?.click()}><strong>Choose a PDF or photo</strong><div className="mut" style={{ fontSize: 14 }}>From files already saved on this device</div></button>
      {error && <p className="err" role="alert">{error}</p>}
    </div>
  )
}
