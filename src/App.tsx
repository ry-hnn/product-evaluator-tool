import { useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { ConversationProvider } from './conversation/ConversationContext'
import { EvaluationPage } from './evaluation/EvaluationPage'
import { HomePage } from './pages/HomePage'
import { NewAssessmentPage } from './pages/NewAssessmentPage'
import { AssessmentProvider } from './persistence/AssessmentContext'
import { loadAssessment } from './persistence/storage'
import { ProcessMapPage } from './processMap/ProcessMapPage'
import { ProcessMapProvider } from './processMap/ProcessMapContext'
import { ProjectProvider } from './project/ProjectContext'
import { QuestionnairePage } from './pages/QuestionnairePage'
import { ReportPage } from './report/ReportPage'

export function App() {
  // Restore the last saved assessment once, before the stores are created
  const [saved] = useState(() => loadAssessment())
  const restoredAt = saved?.savedAt ?? null

  return (
    <ProjectProvider initial={saved?.project} initialUpdatedAt={restoredAt}>
      <ConversationProvider initial={saved?.conversation} initialUpdatedAt={restoredAt}>
        <ProcessMapProvider initial={saved?.processMap} initialUpdatedAt={restoredAt}>
          <AssessmentProvider restoredAt={restoredAt}>
            <Routes>
              <Route element={<AppShell />}>
                <Route index element={<HomePage />} />
                <Route path="/new-assessment" element={<NewAssessmentPage />} />
                <Route path="/questionnaire" element={<QuestionnairePage />} />
                <Route path="/process-map" element={<ProcessMapPage />} />
                <Route path="/evaluation" element={<EvaluationPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
              {/* Outside the app frame so printing shows only the report */}
              <Route path="/report" element={<ReportPage />} />
            </Routes>
          </AssessmentProvider>
        </ProcessMapProvider>
      </ConversationProvider>
    </ProjectProvider>
  )
}
