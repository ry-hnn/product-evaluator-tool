/**
 * Q6 rules: where the process gets its information, and what that means for each step.
 *
 * Only systems the user actually named are reported; nothing is inferred from
 * the industry or process type. When the answer is too vague to check, steps
 * are flagged for confirmation instead of being assumed to have their data.
 */
import type { Answer } from '../conversation/conversationState'
import type { ProcessStep } from '../processMap/processMapState'
import { hasUncertainty, normalize, quoteList, sharedTerms, significantTerms } from './text'
import type { InformationFlag, InformationSources, Recommendation } from './types'

/** Nouns that name a place information is kept. Generic ones need a qualifier ("accounting system", not "the system"). */
const SPECIFIC_SYSTEM_NOUNS = new Set([
  'crm', 'erp', 'pos', 'spreadsheet', 'spreadsheets', 'excel', 'inbox', 'mailbox', 'portal', 'database', 'helpdesk',
  'sharepoint', 'website', 'intranet',
])
const GENERIC_SYSTEM_NOUNS = new Set(['system', 'systems', 'software', 'app', 'platform', 'tool', 'drive', 'sheet', 'sheets'])
const NOT_QUALIFIERS = new Set([
  'the', 'a', 'an', 'our', 'their', 'my', 'your', 'from', 'in', 'on', 'via', 'into', 'internal', 'other', 'same',
  'different', 'multiple', 'several', 'some', 'any', 'each', 'every', 'separate', 'various', 'and', 'or', 'of', 'to',
])
/** A capitalized name after these words is treated as a named tool ("from Shopify", "in QuickBooks"). */
const NAME_PREPOSITIONS = new Set(['from', 'in', 'via', 'on', 'into', 'using', 'through'])

const VAGUE = /\b(various|stuff|things|everything|whatever|it depends|not sure|unsure|no idea|misc)\b/i
const FRAGMENTATION =
  /\b(multiple|several|different|many|separate|various) (systems|tools|places|apps|spreadsheets|sources)\b|\bspread (?:across|between)(?: (?:several|multiple|different|many|separate|various|two|three|four|five))?(?: \w+)?|\bscattered\b|\bre-?(enter|type|key)\w*\b|\bcopy\w* between\b|\b(two|three|four|five) (systems|tools|places|spreadsheets)\b/i

const MIN_SPECIFIC_TERMS = 2

/**
 * Different words people use for the same information, as word stems. An input called "Issue description"
 * is covered by an answer that lists "what is wrong with the equipment".
 */
const SAME_INFORMATION = [
  ['issue', 'problem', 'wrong', 'fault', 'symptom', 'broken'],
  ['perform', 'note'],
  ['address', 'location'],
  ['pric', 'rate', 'cost'],
  ['payment', 'paid'],
]

/** True when the item and the text both mention the same kind of information under any of its names. */
function sameInformation(item: string, text: string): boolean {
  const itemWords = normalize(item).split(' ')
  const textWords = normalize(text).split(' ')
  return SAME_INFORMATION.some((group) => {
    const mentioned = (words: string[]) => words.some((w) => group.some((stem) => w.startsWith(stem)))
    return mentioned(itemWords) && mentioned(textWords)
  })
}

function namedSystems(answer: string): string[] {
  const found = new Map<string, string>()
  const sentences = answer.split(/[.!?\n]+/)
  for (const sentence of sentences) {
    const words = sentence.split(/[\s,;:()]+/).filter(Boolean)
    words.forEach((raw, i) => {
      const word = raw.replace(/[^\w&.-]/g, '')
      const lower = word.toLowerCase()
      const prev = words[i - 1]?.replace(/[^\w&-]/g, '') ?? ''
      let label: string | null = null
      if (SPECIFIC_SYSTEM_NOUNS.has(lower)) {
        label = prev && !NOT_QUALIFIERS.has(prev.toLowerCase()) && /^[A-Z]/.test(prev) ? `${prev} ${word}` : word
      } else if (GENERIC_SYSTEM_NOUNS.has(lower) && prev && !NOT_QUALIFIERS.has(prev.toLowerCase())) {
        label = `${prev} ${word}`
      } else if (i > 0 && /^[A-Z][a-zA-Z0-9]+$/.test(word) && NAME_PREPOSITIONS.has(prev.toLowerCase())) {
        label = word
      }
      if (label && !found.has(label.toLowerCase())) found.set(label.toLowerCase(), label)
    })
  }
  return [...found.values()]
}

export function readInformationSources(answer: Answer | undefined): InformationSources {
  const text = answer?.text.trim() ?? ''
  if (!text) {
    return { status: 'unanswered', text: '', systems: [], fragmentation: null, unclearReason: null }
  }
  const systems = namedSystems(text)
  const fragmentation = text.match(FRAGMENTATION)?.[0] ?? null
  let unclearReason: string | null = null
  if (VAGUE.test(text) || hasUncertainty(text)) unclearReason = 'it is described in general or uncertain terms'
  else if (significantTerms(text).length < MIN_SPECIFIC_TERMS) unclearReason = "it doesn't name specific information or systems"
  return { status: unclearReason ? 'unclear' : 'clear', text, systems, fragmentation, unclearReason }
}

/** Whole-word check so short names like "CRM" still match. */
function mentions(label: string, text: string): boolean {
  const haystack = ` ${normalize(text)} `
  const words = normalize(label)
    .split(' ')
    .filter((w) => w.length >= 2 && !GENERIC_SYSTEM_NOUNS.has(w))
  const keys = words.length ? words : normalize(label).split(' ')
  return keys.every((w) => haystack.includes(` ${w} `))
}

function inputItems(inputs: string): string[] {
  return inputs
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

export function informationFlagsFor(
  step: ProcessStep,
  index: number,
  steps: ProcessStep[],
  sources: InformationSources,
  recommendation: Recommendation,
): InformationFlag[] {
  if (sources.status === 'unanswered') return []
  const flags: InformationFlag[] = []
  const changeCandidate = recommendation === 'automate' || recommendation === 'ai-assist'
  const items = inputItems(step.inputs)

  if (sources.status === 'clear') {
    // Each input should come from a source the user listed or from an earlier step's output
    const earlierOutputs = steps
      .slice(0, index)
      .map((s) => s.outputs)
      .join(' ')
    for (const item of items) {
      const checkable = significantTerms(item.replace(/\(.*?\)/g, ''))
      if (!checkable.length) continue
      const covered = [sources.text, earlierOutputs].some(
        (text) => sharedTerms(text, item).length > 0 || sameInformation(item, text),
      )
      if (!covered) {
        flags.push({
          kind: 'not-in-sources',
          message: `"${item}" isn't among the information sources you listed, and no earlier step produces it. Confirm where it comes from.`,
          detail: item,
        })
      }
    }
  } else if (changeCandidate && items.length) {
    flags.push({
      kind: 'unclear-sources',
      message: `Your answer about information sources is too general to check this step (${sources.unclearReason}). Confirm where ${quoteList(items)} come${items.length === 1 ? 's' : ''} from.`,
      detail: items.join(', '),
    })
  }

  if (changeCandidate && sources.systems.length) {
    const stepText = [step.name, step.description, step.inputs, step.outputs, step.responsible].join(' ')
    const touched = sources.systems.filter((s) => mentions(s, stepText))
    for (const system of touched) {
      flags.push({
        kind: 'integration',
        message: `Relies on ${system}, which you named as an information source. Confirm it can be accessed automatically (for example through an API or export) before planning to ${recommendation === 'automate' ? 'automate' : 'connect AI to'} this step.`,
        detail: system,
      })
    }
    if (touched.length >= 2) {
      flags.push({
        kind: 'fragmented',
        message: `Needs information from ${touched.length} separate systems (${touched.join(', ')}). Combining them usually means an integration or manual copying.`,
        detail: touched.join(', '),
      })
    }
  }

  return flags
}
