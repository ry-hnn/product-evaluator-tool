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

/** The demo project, matching the sample customer-service email workflow. */
export const SAMPLE_PROJECT: Project = {
  name: 'Customer Service Email Workflow',
  processType: 'Customer Service',
  businessGoal: 'Improve response time and reduce manual work in customer service.',
}

export const EMPTY_PROJECT: Project = { name: '', processType: PROCESS_TYPES[0], businessGoal: '' }

interface ProjectContextValue {
  project: Project
  updateProject: (changes: Partial<Project>) => void
  replaceProject: (project: Project) => void
  updatedAt: number | null
}

const ProjectContext = createContext<ProjectContextValue | null>(null)

interface ProjectProviderProps {
  children: ReactNode
  initial?: Project
  initialUpdatedAt?: number | null
}

export function ProjectProvider({ children, initial = SAMPLE_PROJECT, initialUpdatedAt = null }: ProjectProviderProps) {
  const [project, setProject] = useState(initial)
  const [updatedAt, setUpdatedAt] = useState<number | null>(initialUpdatedAt)

  const updateProject = useCallback((changes: Partial<Project>) => {
    setProject((current) => ({ ...current, ...changes }))
    setUpdatedAt(Date.now())
  }, [])

  const replaceProject = useCallback((next: Project) => {
    setProject(next)
    setUpdatedAt(Date.now())
  }, [])

  return (
    <ProjectContext.Provider value={{ project, updateProject, replaceProject, updatedAt }}>{children}</ProjectContext.Provider>
  )
}

export function useProject() {
  const context = useContext(ProjectContext)
  if (!context) throw new Error('useProject must be used within ProjectProvider')
  return context
}
