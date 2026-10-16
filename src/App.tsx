import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { ConversationProvider } from './conversation/ConversationContext'
import { EvaluationPage } from './evaluation/EvaluationPage'
import { HomePage } from './pages/HomePage'
import { NewAssessmentPage } from './pages/NewAssessmentPage'
import { ProcessMapPage } from './processMap/ProcessMapPage'
import { ProcessMapProvider } from './processMap/ProcessMapContext'
import { ProjectProvider } from './project/ProjectContext'
import { QuestionnairePage } from './pages/QuestionnairePage'

export function App() {
  return (
    <ProjectProvider>
      <ConversationProvider>
        <ProcessMapProvider>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<HomePage />} />
              <Route path="/new-assessment" element={<NewAssessmentPage />} />
              <Route path="/questionnaire" element={<QuestionnairePage />} />
              <Route path="/process-map" element={<ProcessMapPage />} />
              <Route path="/evaluation" element={<EvaluationPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </ProcessMapProvider>
      </ConversationProvider>
    </ProjectProvider>
  )
}
