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
const MAX_NAME_WORDS = 10

/** Phrases that mark the next step in a sequence. */
const SEQUENCE_BREAK =
  /\s*;\s*|,?\s+and then\s+|,?\s+then\s+|,?\s+after that,?\s+|,?\s+afterwards,?\s+|,?\s+next,?\s+|,?\s+finally,?\s+|,?\s+once (?:that'?s|this is|it'?s) done,?\s+/i

/** Words that only connect steps and shouldn't start a step name. */
const LEADING_FILLER =
  /^(?:(?:first(?:ly)?|then|next|after that|afterwards|finally|lastly|and|so|also|once (?:that'?s|this is|it'?s) done)[,\s]+)+/i

/** "When the parcel arrives, …", "Two days before, …": context for the next action, not a step of its own. */
const LEAD_IN = /^(?:when|whenever|once|if|after|before|as soon as|while|until|at closing|at the end of|every|each|on day|on the first day|the next day|later|first thing|in the morning|at night|two|three|a few)\b/i

/** Time phrases at the start of a clause without a comma: "Each morning the owner compares…". */
const LEADING_TIME =
  /^(?:on day one|on the first day|each (?:morning|day|week|month|evening|night|quarter|year)|every (?:morning|day|week|month|evening|night|quarter|year)|at closing|at the end of (?:the )?(?:day|week|month|year)|the next day|first thing(?: in the morning)?)\s*,?\s+/i

/** "Customers usually call…", "Sometimes they text…": how often, not what happens. Dropped from step names only. */
const FREQUENCY = /\b(?:usually|normally|typically|generally|often|always|sometimes|occasionally|mostly)\s+/gi

/** "I have to remember to follow up": obligation, not the action. */
const OBLIGATION = /^(?:(?:have|has|need|needs|got) to\s+)?(?:remember to\s+)?/i

/** Where a second action may be joined on: "text me the details, and I get…". */
const COMMA_JOIN = /,\s+(?:and|or|but)\s+/i

/** "…when they need a repair": the condition is context, not part of the step's name. */
const CONDITION = new Set(['when', 'whenever', 'if', 'because', 'since', 'unless', 'until'])

/** When a long name has to be shortened, end it before one of these rather than mid-phrase. */
const PHRASE_START = new Set(['in', 'on', 'at', 'into', 'from', 'using', 'via'])

/** "must approve", "needs to check": the action starts after these. */
const MODALS = new Set(['must', 'should', 'will', 'can', 'may', 'might'])
const MODAL_TO = new Set(['needs', 'need', 'has', 'have'])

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
  'request', 'report', 'fill', 'count', 'place', 'review', 'pick', 'choose', 'build', 'inspect', 'qualify', 'assess',
  'figure', 'work', 'walk', 'fix', 'decide', 'reject', 'accept', 'remove', 'create',
])

/** Words that follow a verb ("writes a reply", "looks up"), used to tell "matches each invoice" from a noun list. */
const AFTER_VERB = new Set([
  'the', 'a', 'an', 'each', 'every', 'all', 'it', 'them', 'this', 'that', 'these', 'those', 'up', 'out', 'back', 'off',
  'down', 'over', 'through', 'their', 'our', 'its', 'his', 'her', 'any', 'some', 'whether', 'what', 'how', 'if',
])

const TRAILING_WORDS = new Set([
  'and', 'or', 'the', 'a', 'an', 'of', 'to', 'in', 'on', 'for', 'with', 'by', 'from', 'into', 'at', 'their', 'our',
  'its', "it's", 'his', 'her', 'your', 'which', 'that', 'whether', 'how', 'what', 'why', 'who', 'where', 'when',
])

function words(text: string) {
  return text.split(/\s+/).filter(Boolean)
}

/** "matches each invoice", "looks up the order", "check it": does this chunk start a new action? */
function startsWithVerb(chunk: string): boolean {
  const [first = '', second = ''] = words(chunk.toLowerCase())
  if (!second) return false // single words are list items ("invoices, receipts")
  if (COMMON_VERBS.has(first) || COMMON_VERBS.has(toBaseVerb(first))) return !['or', 'and', 'nor'].includes(second)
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
interface Clause {
  text: string
  /** Shares the subject of the previous clause ("…, matches each invoice"). */
  continuation: boolean
  /** Lead-in that sets the scene ("When the parcel arrives"), kept in the description. */
  context: string
}

function clauses(answer: string): Clause[] {
  const out: Clause[] = []
  const lines = answer
    .split(/\n+/)
    .map((l) => l.replace(/^\s*(?:\d+[.)]|[-*•])\s+/, '').trim())
    .filter(Boolean)
  for (const line of lines) {
    for (const rawSentence of line.split(/(?<=[.!?])\s+/)) {
      // "HR then checks…": here "then" is part of the clause, not a break between steps
      const sentence = rawSentence.replace(/^((?:the\s+)?[\w'-]+)\s+then\s+/i, '$1 ')
      for (const rawSegment of sentence.replace(/[.!?]+$/, '').split(SEQUENCE_BREAK)) {
        // "Each morning the owner…": keep the time phrase as context
        const time = rawSegment.match(LEADING_TIME)?.[0] ?? ''
        const segment = rawSegment.slice(time.length)
        let context = time.replace(/[\s,]+$/, '')
        // Split comma lists only where the next part is a new action, not a list of nouns
        const parts = segment.split(/,\s*/)
        let current = parts[0]
        let continuation = false
        for (const part of parts.slice(1)) {
          const candidate = part.replace(/^and\s+/i, '')
          // A new action ("matches each invoice") or a new person acting ("the finance manager approves")
          const newSubject = namedActor(candidate) !== null || GENERIC_SUBJECT.test(candidate)
          if (LEAD_IN.test(current) && words(current).length <= 8) {
            // "When the parcel arrives, the warehouse inspects…": the lead-in describes when, not a step
            context = context ? `${context}, ${current}` : current
            current = candidate
            continuation = !newSubject && startsWithVerb(candidate)
          } else if (newSubject || startsWithVerb(candidate)) {
            out.push({ text: current, continuation, context })
            context = ''
            current = candidate
            // A continuation shares the previous subject; a new subject ("someone…", "the manager…") starts its own clause
            continuation = !newSubject
          } else {
            current += `, ${part}`
          }
        }
        out.push({ text: current, continuation, context })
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
    const thirdPerson = verb.endsWith('s') && !verb.endsWith('ss') && verb.length > 2 && !MODAL_TO.has(verb)
    const modal = MODALS.has(verb) ? 1 : MODAL_TO.has(verb) && w[i + 1]?.toLowerCase() === 'to' ? 2 : 0
    // "Patients call…", "Employees request…": plural subject with a base-form verb
    const baseVerb = COMMON_VERBS.has(verb) && /s$/i.test(w[i - 1])
    if (!thirdPerson && !modal && !baseVerb) continue
    const subject = w
      .slice(0, i)
      .join(' ')
      .replace(/^(the|a|an|our|their)\s+/i, '')
    // "IT reviews…" (the team, not the pronoun "it")
    const isActor = subject === 'IT' || actorType(subject.replace(/'s$/, '')) !== 'unknown'
    if (subject && isActor) return { subject, verbIndex: i + modal }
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

/** A second action after ", and" belongs in the description; a list ("orders, invoices, and receipts") stays. */
function firstAction(action: string): string {
  const join = action.match(COMMA_JOIN)
  if (!join || join.index === undefined) return action
  const rest = action.slice(join.index + join[0].length)
  const newAction = GENERIC_SUBJECT.test(rest) || namedActor(rest) !== null || startsWithVerb(rest)
  return newAction ? action.slice(0, join.index) : action
}

function nameFrom(action: string, verbFirst: boolean): string {
  let w = words(firstAction(action.replace(OBLIGATION, '')))
  const condition = w.findIndex((word, i) => i >= 2 && CONDITION.has(word.toLowerCase()))
  if (condition !== -1) w = w.slice(0, condition)
  if (verbFirst && w.length) w[0] = toBaseVerb(w[0])
  // "…and pays the invoice" → "…and pay the invoice"
  for (let i = 1; i < w.length; i++) {
    if (w[i - 1].toLowerCase() === 'and' && /s$/i.test(w[i]) && COMMON_VERBS.has(toBaseVerb(w[i]))) w[i] = toBaseVerb(w[i])
  }
  let name = w.slice(0, MAX_NAME_WORDS)
  while (name.length > 2 && TRAILING_WORDS.has(name[name.length - 1].toLowerCase())) name = name.slice(0, -1)
  if (w.length > MAX_NAME_WORDS) {
    // "…prepare an invoice in our accounting" → "…prepare an invoice"
    for (let i = name.length - 1; i >= 4; i--) {
      if (PHRASE_START.has(name[i].toLowerCase())) {
        name = name.slice(0, i)
        break
      }
    }
  }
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
    .map(({ text, continuation, context }) => {
      const { responsible, action, verbFirst } = splitSubject(text.replace(FREQUENCY, ''), continuation)
      return {
        id: makeId(),
        name: nameFrom(action, verbFirst),
        description: context ? `${capitalize(context)}, ${text}.` : `${capitalize(text)}.`,
        responsible,
        inputs: '',
        outputs: '',
        icon: iconFor(text),
      }
    })
}
