/**
 * Keyword rules and text helpers for the evaluation engine.
 *
 * Every rule is a plain word-stem list so a reviewer can see exactly why a
 * step was flagged. Stems match the start of a word, e.g. `classif` matches
 * "classify", "classified" and "classification".
 */

/** One shared word ("email") is weak evidence that an answer refers to a step; two or more is a real link. */
export const STRONG_FRICTION_LINK = 2

/** Routine, rule-following work: moving, recording, or fetching information. */
export const ROUTINE = [
  'receiv', 'record', 'log', 'updat', 'enter', 'input', 'copy', 'copie', 'transfer', 'sync', 'file', 'filing',
  'archiv', 'export', 'import', 'forward', 'rout', 'notif', 'schedul', 'look', 'lookup', 'retriev', 'fetch',
  'collect', 'gather', 'track', 'upload', 'download', 'store', 'save', 'remind', 'confirm', 'populat', 'tag',
]

/** Work that needs reading, interpreting or writing: where AI assistance can help. */
export const INTERPRETIVE = [
  'classif', 'categori', 'triag', 'review', 'read', 'interpret', 'summar', 'draft', 'identif', 'determin',
  'analy', 'extract', 'prioriti', 'respond', 'response', 'repl', 'writ', 'compos', 'understand', 'match',
  'research', 'translat', 'answer', 'sort',
]

/** Decisions, authorizations and sensitive matters that need an accountable person. */
export const JUDGMENT = [
  'approv', 'decid', 'decision', 'authori', 'sign', 'negotiat', 'escalat', 'exception', 'refund', 'credit',
  'discount', 'pric', 'hire', 'hiring', 'fire', 'terminat', 'legal', 'complian', 'diagnos', 'judg', 'dispute',
  'complaint', 'waive', 'override', 'sensitive', 'contract', 'disciplin',
]

/** Actions whose effects leave the building or are hard to undo. */
export const CONSEQUENTIAL = [
  'send', 'sent', 'refund', 'pay', 'charg', 'cancel', 'delet', 'publish', 'submit', 'remov', 'ship',
  'invoic', 'transfer',
]

/** Changes to the record of truth. */
export const RECORD_CHANGE = ['updat', 'record', 'log', 'enter', 'modif', 'chang', 'edit', 'overwrit']

/** Words that start like a keyword but mean something else. */
const NOT_KEYWORDS = new Set([
  'signal', 'signals', 'significant', 'significantly', 'ready', 'logic', 'login', 'logins', 'enterprise',
  'responsible', 'responsibility', 'editor', 'edition', 'firewall', 'shipping', 'payroll',
  'lookout', 'tagline', 'storefront',
])

const SYSTEM_ACTOR = /\b(system|software|crm|erp|tool|platform|automation|bot|inbox|app|database|portal)\b/i
const HUMAN_ACTOR =
  /\b(team|manager|staff|agent|customer|owner|person|rep|department|lead|operations|admin|accountant|clerk|supervisor|hr|hire|employee|technician|receptionist|assistant|coordinator|director|officer|specialist|analyst|driver|nurse|doctor|partner)\b/i

/** Words too generic to count as evidence that an answer refers to a specific step. */
const GENERIC = new Set([
  'that', 'this', 'with', 'from', 'into', 'then', 'they', 'them', 'their', 'there', 'when', 'what', 'which',
  'where', 'have', 'need', 'about', 'more', 'most', 'time', 'work', 'process', 'step', 'team', 'customer',
  'information', 'data', 'system', 'people', 'someone', 'every', 'also', 'just', 'some', 'other', 'does',
  'done', 'make', 'made', 'take', 'lot', 'really', 'usual', 'often', 'sometime', 'thing', 'because',
  'between', 'before', 'after', 'each', 'very', 'much', 'many', 'being', 'will', 'would', 'could', 'should',
  'over', 'only', 'than', 'even', 'like', 'want', 'sure', 'today', 'around', 'until', 'while', 'your', 'ours',
  'request', 'manual', 'right', 'wrong', 'whether', 'handl', 'someth',
])

export function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9$]+/g, ' ').trim()
}

/** Crude suffix stripping so "looking up order details" meets "look up order detail". */
export function stem(word: string): string {
  let w = word
  if (w.endsWith('ies') && w.length > 5) w = w.slice(0, -3) + 'y'
  for (const suffix of ['ing', 'ed', 'es', 's']) {
    if (w.endsWith(suffix) && w.length - suffix.length >= 4) {
      w = w.slice(0, -suffix.length)
      break
    }
  }
  return w
}

/** Lexicon stems found in the text, reported as the original words for explanations. */
export function findKeywords(text: string, lexicon: string[]): string[] {
  const found = new Set<string>()
  for (const word of normalize(text).split(' ')) {
    if (!NOT_KEYWORDS.has(word) && lexicon.some((s) => word.startsWith(s))) found.add(word)
  }
  return [...found]
}

function significantStems(text: string): Map<string, string> {
  const stems = new Map<string, string>()
  for (const word of normalize(text).split(' ')) {
    if (word.length < 4) continue
    const s = stem(word)
    if (!GENERIC.has(s) && !GENERIC.has(word)) stems.set(s, word)
  }
  return stems
}

/** Specific (non-generic) words in a piece of text, as written. */
export function significantTerms(text: string): string[] {
  return [...significantStems(text).values()]
}

/** Specific words shared by a free-text answer and a step, e.g. "order", "lookup". */
export function sharedTerms(answer: string, stepText: string): string[] {
  if (!answer.trim()) return []
  const fromAnswer = significantStems(answer)
  const fromStep = significantStems(stepText)
  return [...fromAnswer.keys()].filter((s) => fromStep.has(s)).map((s) => fromStep.get(s)!)
}

export function actorType(responsible: string): 'system' | 'human' | 'unknown' {
  if (SYSTEM_ACTOR.test(responsible)) return 'system'
  if (HUMAN_ACTOR.test(responsible)) return 'human'
  return 'unknown'
}

/** Inputs written with hedges like "(if available)" or "unknown". */
export function hasUncertainty(text: string): boolean {
  return /\bif available\b|\bunknown\b|\bunclear\b|\btbd\b|\bnot sure\b|\?/.test(text.toLowerCase())
}

/** "A", "A and B", "A, B and C". */
export function joinList(items: string[]): string {
  return items.length <= 2 ? items.join(' and ') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}

export function quoteList(words: string[], max = 3): string {
  return words
    .slice(0, max)
    .map((w) => `"${w}"`)
    .join(', ')
}
