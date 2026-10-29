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
  'request', 'creat', 'assign', 'captur', 'check', 'build', 'generat', 'calculat', 'compar', 'prepar', 'count',
  'reconcil', 'invoic', 'distribut',
]

/**
 * Action verbs that are also common nouns ("order", "email", "book"). They count as routine work only
 * when they start the step name, where they're almost always the action: "Order desk and badge".
 */
export const LEADING_ACTION_VERBS = new Set([
  'order', 'request', 'email', 'call', 'text', 'message', 'book', 'contact', 'create', 'assign', 'send', 'issue',
  'submit', 'ship', 'pay', 'place', 'set', 'schedule', 'publish', 'post', 'notify', 'invoice', 'process', 'run',
])

/** Work that needs reading, interpreting or writing: where AI assistance can help. */
export const INTERPRETIVE = [
  'classif', 'categori', 'triag', 'review', 'read', 'interpret', 'summar', 'draft', 'identif', 'determin',
  'analy', 'extract', 'prioriti', 'respond', 'response', 'repl', 'writ', 'compos', 'understand', 'match',
  'research', 'translat', 'answer', 'sort', 'verif',
]

/**
 * Decisions and authorizations made in this step: an accountable person should own them.
 * Past-tense forms ("the approved payment") describe a decision made elsewhere and are ignored.
 */
export const DECISION = [
  'approv', 'decid', 'decision', 'authori', 'sign', 'negotiat', 'escalat', 'terminat', 'diagnos', 'judg',
  'waive', 'override', 'disciplin', 'qualif', 'assess', 'inspect', 'choos', 'select', 'pick', 'reject', 'dismiss',
]

/**
 * Sensitive subjects. On their own they don't make a step a decision ("Issue refund in Shopify" executes one
 * made earlier), but they require a person to approve before anything is executed.
 */
export const SENSITIVE = [
  'refund', 'credit', 'discount', 'pric', 'contract', 'legal', 'complian', 'dispute', 'complaint', 'sensitive',
  'exception', 'clinical', 'medical', 'patient', 'salar', 'confidential', 'lawsuit', 'visa',
]

/** Person-to-person work that relies on relationship or presence. Matched as whole words. */
export const INTERPERSONAL = new Set([
  'coach', 'coaches', 'coaching', 'mentor', 'mentors', 'interview', 'interviews', 'welcome', 'welcomes', 'walk',
  'walks', 'meet', 'meets', 'train', 'trains', 'counsel', 'counsels', 'comfort', 'comforts', 'reassure', 'reassures',
])

/** Money actually moving: always needs a person to approve each one. Matched as whole words. */
export const MONEY_MOVEMENT = new Set(['pay', 'pays', 'paying', 'refund', 'refunds', 'refunding', 'charge', 'charges', 'charging'])

/** Actions whose effects leave the building or are hard to undo. */
export const CONSEQUENTIAL = [
  'send', 'sent', 'refund', 'pay', 'charg', 'cancel', 'delet', 'publish', 'submit', 'remov', 'ship',
  'invoic', 'transfer',
]

/** Details that arrive in a conversation rather than a form. Matched as whole words. */
export const SPOKEN_CHANNEL = new Set([
  'call', 'calls', 'called', 'calling', 'phone', 'phones', 'phoned', 'voicemail', 'voicemails', 'conversation',
  'conversations',
])

/** Writing details down. Together with a spoken channel, this is intake that needs interpreting. */
export const CAPTURE = ['writ', 'note', 'captur', 'jot', 'take down', 'takes down']

/** Changes to the record of truth. */
export const RECORD_CHANGE = ['updat', 'record', 'log', 'enter', 'modif', 'chang', 'edit', 'overwrit']

/** Words that start like a keyword but mean something else. */
const NOT_KEYWORDS = new Set([
  'signal', 'signals', 'significant', 'significantly', 'ready', 'logic', 'login', 'logins', 'enterprise',
  'responsible', 'responsibility', 'editor', 'edition', 'firewall', 'shipping', 'payroll',
  'lookout', 'tagline', 'storefront', 'contractor', 'contractors', 'signature', 'signatures', 'exceptional',
  'exceptionally', 'counter', 'counters', 'builder',
])

const SYSTEM_ACTOR = /\b(system|software|crm|erp|tool|platform|automation|bot|inbox|app|database|portal)\b/i
const HUMAN_ACTOR =
  /\b(team|manager|staff|agent|customer|owner|person|rep|department|lead|operations|admin|accountant|clerk|supervisor|hr|hire|employee|technician|receptionist|assistant|coordinator|director|officer|specialist|analyst|driver|nurse|doctor|partner|dentist|chef|cook|bookkeeper|engineer|tenant|patient|candidate|contractor|client|member|volunteer|student|teacher|warehouse|bookkeeping)s?\b/i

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
  for (const compound of text.toLowerCase().match(/\b[a-z]+(?:-[a-z]+)+\b/g) ?? []) stems.set(compound, compound)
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
