/**
 * Drafts process-map steps from the free-text answer to "How does the process work today?" (Q2).
 *
 * The draft is a starting point for the user to review, not an interpretation:
 * - Each step comes from one action in the user's own words; their sentence is kept as the description.
 * - "Responsible" is filled only when the user named an actor ("the finance manager approves…").
 * - Inputs and outputs are left blank: the answer doesn't state them, and we don't invent them.
 */
import { actorType } from '../evaluation/text'
import type { ProcessStep, StepIcon } from './processMapState'

export const MAX_DRAFT_STEPS = 12
const MAX_NAME_WORDS = 8

/** Phrases that mark the next step in a sequence. */
const SEQUENCE_BREAK =
  /\s*;\s*|,?\s+and then\s+|,?\s+then\s+|,?\s+after that,?\s+|,?\s+afterwards,?\s+|,?\s+next,?\s+|,?\s+finally,?\s+|,?\s+once (?:that'?s|this is|it'?s) done,?\s+/i

/** Words that only connect steps and shouldn't start a step name. */
const LEADING_FILLER =
  /^(?:(?:first(?:ly)?|then|next|after that|afterwards|finally|lastly|and|so|also|once (?:that'?s|this is|it'?s) done)[,\s]+)+/i

/** Subjects that don't identify who does the work. */
const GENERIC_SUBJECT = /^(?:someone|somebody|we|i|they|he|she|you|a person|one of us|the team|our team|staff)\s+/i

/** Base-form verbs people use when listing steps ("receive the invoice, check it, approve it"). */
const COMMON_VERBS = new Set([
  'receive', 'check', 'send', 'review', 'approve', 'enter', 'update', 'create', 'call', 'email', 'file', 'pay',
  'schedule', 'assign', 'notify', 'verify', 'confirm', 'prepare', 'draft', 'write', 'sign', 'ship', 'pack', 'book',
  'reply', 'respond', 'log', 'record', 'look', 'find', 'match', 'compare', 'calculate', 'read', 'classify', 'sort',
  'route', 'forward', 'copy', 'upload', 'download', 'print', 'scan', 'collect', 'gather', 'close', 'submit',
  'escalate', 'decide', 'contact', 'follow', 'track', 'test', 'inspect', 'deliver', 'install', 'enter', 'add',
  'move', 'save', 'store', 'archive', 'invoice', 'quote', 'hire', 'train', 'onboard', 'get', 'pull', 'put', 'set',
])

/** Words that follow a verb ("writes a reply", "looks up"), used to tell "matches each invoice" from a noun list. */
const AFTER_VERB = new Set([
  'the', 'a', 'an', 'each', 'every', 'all', 'it', 'them', 'this', 'that', 'these', 'those', 'up', 'out', 'back', 'off',
  'down', 'over', 'through', 'their', 'our', 'its', 'his', 'her', 'any', 'some', 'whether', 'what', 'how', 'if',
])

const TRAILING_WORDS = new Set(['and', 'or', 'the', 'a', 'an', 'of', 'to', 'in', 'on', 'for', 'with', 'by', 'from', 'into', 'at'])

function words(text: string) {
  return text.split(/\s+/).filter(Boolean)
}

/** "matches each invoice", "looks up the order", "check it": does this chunk start a new action? */
function startsWithVerb(chunk: string): boolean {
  const [first = '', second = ''] = words(chunk.toLowerCase())
  if (!second) return false // single words are list items ("invoices, receipts")
  if (COMMON_VERBS.has(first) || COMMON_VERBS.has(toBaseVerb(first))) return true
  const thirdPerson = first.length > 3 && first.endsWith('s') && !first.endsWith('ss')
  return thirdPerson && AFTER_VERB.has(second)
}

/** "approves" → "approve", "copies" → "copy", "matches" → "match". */
function toBaseVerb(word: string): string {
  const lower = word.toLowerCase()
  if (lower.endsWith('ies') && lower.length > 4) return lower.slice(0, -3) + 'y'
  if (/(ss|sh|ch|x|z)es$/.test(lower)) return lower.slice(0, -2)
  if (lower.endsWith('s') && !lower.endsWith('ss')) return lower.slice(0, -1)
  return lower
}

const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)

/** Break the answer into action clauses, keeping each clause's sentence position. */
function clauses(answer: string): { text: string; continuation: boolean }[] {
  const out: { text: string; continuation: boolean }[] = []
  const lines = answer
    .split(/\n+/)
    .map((l) => l.replace(/^\s*(?:\d+[.)]|[-*•])\s+/, '').trim())
    .filter(Boolean)
  for (const line of lines) {
    for (const sentence of line.split(/(?<=[.!?])\s+/)) {
      for (const segment of sentence.replace(/[.!?]+$/, '').split(SEQUENCE_BREAK)) {
        // Split comma lists only where the next part is a new action, not a list of nouns
        const parts = segment.split(/,\s*/)
        let current = parts[0]
        let continuation = false
        for (const part of parts.slice(1)) {
          const candidate = part.replace(/^and\s+/i, '')
          // A new action ("matches each invoice") or a new person acting ("the finance manager approves")
          const newSubject = namedActor(candidate) !== null || GENERIC_SUBJECT.test(candidate)
          if (newSubject || startsWithVerb(candidate)) {
            out.push({ text: current, continuation })
            current = candidate
            // A continuation shares the previous subject; a new subject ("someone…", "the manager…") starts its own clause
            continuation = !newSubject
          } else {
            current += `, ${part}`
          }
        }
        out.push({ text: current, continuation })
      }
    }
  }
  return out.map((c) => ({ ...c, text: c.text.replace(LEADING_FILLER, '').trim() })).filter((c) => words(c.text).length >= 2)
}

/** "the finance manager approves payment" → the actor and the index of their verb. */
function namedActor(clause: string): { subject: string; verbIndex: number } | null {
  const w = words(clause)
  for (let i = 1; i <= 3 && i < w.length; i++) {
    const verb = w[i].toLowerCase()
    if (!(verb.endsWith('s') && !verb.endsWith('ss') && verb.length > 2)) continue
    const subject = w
      .slice(0, i)
      .join(' ')
      .replace(/^(the|a|an|our|their)\s+/i, '')
    if (subject && actorType(subject) !== 'unknown') return { subject, verbIndex: i }
  }
  return null
}

/** Pull out a named actor ("the finance manager approves…") and the action that follows. */
function splitSubject(clause: string, continuation: boolean): { responsible: string; action: string; verbFirst: boolean } {
  if (continuation) return { responsible: '', action: clause, verbFirst: true }
  if (GENERIC_SUBJECT.test(clause)) return { responsible: '', action: clause.replace(GENERIC_SUBJECT, ''), verbFirst: true }
  const actor = namedActor(clause)
  if (actor) {
    return { responsible: capitalize(actor.subject), action: words(clause).slice(actor.verbIndex).join(' '), verbFirst: true }
  }
  return { responsible: '', action: clause, verbFirst: false }
}

function nameFrom(action: string, verbFirst: boolean): string {
  const w = words(action)
  if (verbFirst && w.length) w[0] = toBaseVerb(w[0])
  let name = w.slice(0, MAX_NAME_WORDS)
  while (name.length > 2 && TRAILING_WORDS.has(name[name.length - 1].toLowerCase())) name = name.slice(0, -1)
  return capitalize(name.join(' ').replace(/[,:;]+$/, ''))
}

function iconFor(text: string): StepIcon {
  const t = text.toLowerCase()
  if (/\b(approv|sign|log|updat|complet|schedul|close|confirm|finish)\w*/.test(t)) return 'check'
  if (/\b(repl|respon|draft|writ|send|sent|messag|call|notif)\w*/.test(t)) return 'message'
  if (/\b(look\w* up|lookup|retriev|crm|erp|database|find|record|enter|copy|copie)\w*/.test(t)) return 'database'
  if (/\b(classif|review|identif|determin|check|match|compar|read|work\w* out|sort|triag)\w*/.test(t)) return 'search'
  if (/\b(email|inbox|mail|receiv|arriv)\w*/.test(t)) return 'mail'
  return 'step'
}

export function draftStepsFromDescription(answer: string, makeId: () => string = () => `step-${crypto.randomUUID()}`): ProcessStep[] {
  return clauses(answer)
    .slice(0, MAX_DRAFT_STEPS)
    .map(({ text, continuation }) => {
      const { responsible, action, verbFirst } = splitSubject(text, continuation)
      return {
        id: makeId(),
        name: nameFrom(action, verbFirst),
        description: `${capitalize(text)}.`,
        responsible,
        inputs: '',
        outputs: '',
        icon: iconFor(text),
      }
    })
}
