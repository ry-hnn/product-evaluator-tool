import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

export interface Project {
  name: string
  processType: string
  businessGoal: string
}

export const PROCESS_TYPES = [
  'Customer Service',
  'Sales',
  'Operations',
  'Finance & Accounting',
  'Human Resources',
  'Other',
]

const INITIAL_PROJECT: Project = {
  name: 'Customer Service Email Workflow',
  processType: 'Customer Service',
  businessGoal: 'Improve response time and reduce manual work in customer service.',
}

interface ProjectContextValue {
  project: Project
  updateProject: (changes: Partial<Project>) => void
  updatedAt: number | null
}

const ProjectContext = createContext<ProjectContextValue | null>(null)

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [project, setProject] = useState(INITIAL_PROJECT)
  const [updatedAt, setUpdatedAt] = useState<number | null>(null)

  const updateProject = useCallback((changes: Partial<Project>) => {
    setProject((current) => ({ ...current, ...changes }))
    setUpdatedAt(Date.now())
  }, [])

  return <ProjectContext.Provider value={{ project, updateProject, updatedAt }}>{children}</ProjectContext.Provider>
}

export function useProject() {
  const context = useContext(ProjectContext)
  if (!context) throw new Error('useProject must be used within ProjectProvider')
  return context
}
