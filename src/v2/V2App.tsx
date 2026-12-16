import { Route, Routes, Navigate } from 'react-router-dom'
import { V2Login } from './Login'
import { V2Open, V2Protected } from './V2Layout'
import { V2AddPatient, V2Patients } from './Patients'
import { V2Home } from './Home'
import { V2Trend } from './Trend'
import { V2Add } from './Add'
import { V2Meds } from './Meds'
import { V2Summary } from './Summary'

/** HealthKeeper v2, mounted at /v2. v1 (/onboarding, /app) is unchanged. */
export default function V2App() {
  return (
    <Routes>
      <Route index element={<V2Login />} />
      <Route element={<V2Open />}>
        <Route path="patients/new" element={<V2AddPatient />} />
      </Route>
      <Route element={<V2Protected />}>
        <Route path="patients" element={<V2Patients />} />
        <Route path="home" element={<V2Home />} />
        <Route path="trend/:key" element={<V2Trend />} />
        <Route path="add" element={<V2Add />} />
        <Route path="meds" element={<V2Meds />} />
        <Route path="summary" element={<V2Summary />} />
      </Route>
      <Route path="*" element={<Navigate to="/v2" replace />} />
    </Routes>
  )
}
