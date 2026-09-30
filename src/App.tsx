import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { EvaluationPage } from './pages/EvaluationPage'
import { ActionPlanPage, OpportunitiesPage, ProcessMapPage } from './pages/PlaceholderPages'

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/evaluation" element={<EvaluationPage />} />
        <Route path="/process-map" element={<ProcessMapPage />} />
        <Route path="/opportunities" element={<OpportunitiesPage />} />
        <Route path="/action-plan" element={<ActionPlanPage />} />
        <Route path="*" element={<Navigate to="/evaluation" replace />} />
      </Route>
    </Routes>
  )
}
