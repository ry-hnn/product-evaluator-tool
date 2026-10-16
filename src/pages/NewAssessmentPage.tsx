import { List } from 'lucide-react'
import { Field, Input, Select } from '../components/Field'
import { Panel } from '../components/Panel'
import { TextArea } from '../components/TextArea'
import { PROCESS_TYPES, useProject } from '../project/ProjectContext'
import styles from './FlowPage.module.css'

export function NewAssessmentPage() {
  const { project, updateProject } = useProject()

  return (
    <div className={styles.page}>
      <Panel icon={<List size={32} />} title="New Assessment" subtitle="Set up the process you want to evaluate">
        <div className={styles.form}>
          <Field label="Project name" htmlFor="project-name" hint="Shown in the header so you always know which assessment you're in.">
            <Input
              id="project-name"
              value={project.name}
              placeholder="e.g. Customer Service Email Workflow"
              onChange={(e) => updateProject({ name: e.target.value })}
            />
          </Field>
          <Field label="Process type" htmlFor="process-type">
            <Select
              id="process-type"
              value={project.processType}
              onChange={(e) => updateProject({ processType: e.target.value })}
            >
              {PROCESS_TYPES.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </Select>
          </Field>
          <Field label="Business goal" htmlFor="business-goal" hint="One or two sentences. You'll go into more detail in the questionnaire.">
            <TextArea
              id="business-goal"
              value={project.businessGoal}
              placeholder="e.g. Improve response time and reduce manual work in customer service."
              onChange={(e) => updateProject({ businessGoal: e.target.value })}
            />
          </Field>
        </div>
      </Panel>
    </div>
  )
}
