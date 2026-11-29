import { getDialect, givenKeyword, scenarioKeyword, type Dialect } from './dialect'
import { lintGherkin, type Finding } from './lint'
import { defaultConfig, type LintConfig } from './rules'

export interface ScenarioDraft {
  name: string
  tags: string
  given: string
  when: string
  then: string
}

export const emptyDraft: ScenarioDraft = { name: '', tags: '', given: '', when: '', then: '' }

const word = (keywords: readonly string[]) => keywords.find((k) => k.trim() !== '*') ?? keywords[0]
const lines = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean)

/** Normalises "smoke, @pay  wip" to "@smoke @pay @wip". */
export const normaliseTags = (tags: string) =>
  tags
    .split(/[\s,]+/)
    .map((t) => t.trim().replace(/^@*/, ''))
    .filter(Boolean)
    .map((t) => '@' + t)
    .join(' ')

/** The draft as Gherkin, indented to sit inside a Feature. Context and outcomes chain with And. */
export function draftToGherkin(draft: ScenarioDraft, dialectCode: string, indent = 2): string {
  const d: Dialect = getDialect(dialectCode)
  const pad = ' '.repeat(indent)
  const step = (kw: string, text: string) => `${pad}  ${kw}${text}`
  const and = word(d.and)
  const out: string[] = []
  const tags = normaliseTags(draft.tags)
  if (tags) out.push(pad + tags)
  out.push(`${pad}${scenarioKeyword(d)}: ${draft.name.trim()}`)
  lines(draft.given).forEach((g, i) => out.push(step(i === 0 ? givenKeyword(d) : and, g)))
  if (draft.when.trim()) out.push(step(word(d.when), draft.when.trim()))
  lines(draft.then).forEach((t, i) => out.push(step(i === 0 ? word(d.then) : and, t)))
  return out.join('\n')
}

export const isDraftComplete = (d: ScenarioDraft) => !!d.name.trim() && !!d.when.trim() && lines(d.then).length > 0

/** Appends the scenario to the document; starts a Feature (with its language header) if there is none. */
export function insertDraft(source: string, draft: ScenarioDraft, dialectCode: string, featureName: string): string {
  const scenario = draftToGherkin(draft, dialectCode)
  const hasFeature = getDialect(dialectCode).feature.some((k) => new RegExp(`^\\s*${k}:`, 'm').test(source))
  if (!hasFeature) {
    const header = dialectCode === 'en' ? '' : `# language: ${dialectCode}\n`
    return `${header}${getDialect(dialectCode).feature[0]}: ${featureName}\n\n${scenario}\n`
  }
  return source.replace(/\s*$/, '') + '\n\n' + scenario + '\n'
}

/** Findings for the draft alone, so the assistant can coach while the user types. Formatting rules are left out. */
export function lintDraft(draft: ScenarioDraft, dialectCode: string, config: LintConfig = defaultConfig): Finding[] {
  const d = getDialect(dialectCode)
  const header = `# language: ${dialectCode}\n${d.feature[0]}: Draft\n\n`
  const offset = header.split('\n').length - 1
  const named = { ...draft, name: draft.name.trim() || '…' }
  return lintGherkin(header + draftToGherkin(named, dialectCode) + '\n', config, dialectCode)
    .findings.filter((f) => !f.ruleId.startsWith('format-') && f.ruleId !== 'syntax-error')
    .map((f) => ({ ...f, line: f.line - offset, fix: undefined }))
}
