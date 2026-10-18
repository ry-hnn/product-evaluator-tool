import type { ProcessAssessment } from '../evaluation/types'

export interface ReportReadiness {
  /** True only when every answer is in and every step could be assessed. */
  complete: boolean
  /** What still needs doing before the report can be treated as final. */
  issues: string[]
}

export function reportReadiness(assessment: ProcessAssessment): ReportReadiness {
  const issues: string[] = []
  if (assessment.status === 'empty') issues.push('The process map has no steps.')
  const missing = assessment.missingAnswers.length
  if (missing) issues.push(`${missing} questionnaire answer${missing === 1 ? ' is' : 's are'} missing.`)
  const unclear = assessment.counts.investigate
  if (unclear) issues.push(`${unclear} step${unclear === 1 ? ' needs' : 's need'} more detail before ${unclear === 1 ? 'it' : 'they'} can be assessed.`)
  return { complete: issues.length === 0, issues }
}

const longDate = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function formatReportDate(date: Date): string {
  return longDate.format(date)
}

/** Used as the page title, which browsers suggest as the PDF file name. */
export function reportFileTitle(projectName: string, date: Date, complete: boolean): string {
  const name = projectName.trim().replace(/[\\/:*?"<>|]+/g, '-') || 'Untitled assessment'
  return `${name} - Process Assessment${complete ? '' : ' (Draft)'} - ${isoDate(date)}`
}
