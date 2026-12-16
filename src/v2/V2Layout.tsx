import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useSession } from '../state/session'
import { RecordsProvider } from '../app/recordsContext'
import './v2.css'

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#0E5A64" />
      <path d="M16 6 L24 9 V16 C24 21 20.5 24.5 16 26 C11.5 24.5 8 21 8 16 V9 Z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      <path d="M16 12v8M12 16h8" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

const TABS = [
  { to: '/v2/home', label: 'Labs', icon: <path d="M3 16 L8 10 L12 13 L19 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /> },
  { to: '/v2/meds', label: 'Medicines', icon: <rect x="3" y="8" width="16" height="7" rx="3.5" transform="rotate(-35 11 11.5)" fill="none" stroke="currentColor" strokeWidth="2" /> },
  { to: '/v2/add', label: 'Add', plus: true },
  { to: '/v2/summary', label: 'Summary', icon: <path d="M5 3h9l4 4v12H5zM8 11h7M8 15h7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /> },
  { to: '/v2/patients', label: 'Patients', icon: <><circle cx="11" cy="7" r="3.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M4 19c0-4 3-6 7-6s7 2 7 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></> },
]

/** Header + content + bottom nav, as one full-height column so the nav sits at the bottom. */
export function V2Shell({ nav = true }: { nav?: boolean }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { signOut, activePerson } = useSession()
  return (
    <div className="v2">
      <header className="v2-head">
        <div className="brand"><Logo />HealthKeeper</div>
        <button className="lnk" onClick={async () => { await signOut(); navigate('/v2', { replace: true }) }}>Sign out</button>
      </header>
      <main className="v2-main"><Outlet /></main>
      {nav && activePerson && (
        <nav className="v2-nav" aria-label="Main">
          {TABS.map((t) => {
            const on = pathname === t.to || (t.to === '/v2/home' && pathname.startsWith('/v2/trend'))
            return (
              <button key={t.to} className={`${on ? 'on' : ''} ${t.plus ? 'add' : ''}`} onClick={() => navigate(t.to)} aria-current={on ? 'page' : undefined}>
                <span className="pl">{t.plus ? '+' : <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">{t.icon}</svg>}</span>
                {t.label}
              </button>
            )
          })}
        </nav>
      )}
    </div>
  )
}

/** Signed-in area: needs a session and at least one patient. */
export function V2Protected() {
  const { status, canEnterApp, persons } = useSession()
  if (status !== 'authenticated') return <Navigate to="/v2" replace />
  if (!canEnterApp && persons.length === 0) return <Navigate to="/v2/patients/new" replace />
  return (
    <RecordsProvider>
      <V2Shell />
    </RecordsProvider>
  )
}

/** Signed in, but a patient may not exist yet (the add-patient step). */
export function V2Open() {
  const { status } = useSession()
  if (status !== 'authenticated') return <Navigate to="/v2" replace />
  return <V2Shell nav={false} />
}
