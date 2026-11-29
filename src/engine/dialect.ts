import { dialects, type Dialect } from '@cucumber/gherkin'

export type { Dialect }

export const getDialect = (code: string | undefined): Dialect => (code && dialects[code]) || dialects.en

/** Step keywords of a dialect, longest first so "And " never shadows a longer keyword. Includes "* ". */
export const stepKeywords = (d: Dialect): string[] =>
  [...new Set([...d.given, ...d.when, ...d.then, ...d.and, ...d.but])].sort((a, b) => b.length - a.length)

/** First "Given" keyword that is a real word, not "* ". */
export const givenKeyword = (d: Dialect): string => d.given.find((k) => k.trim() !== '*') ?? d.given[0]

export const isOutlineKeyword = (d: Dialect, keyword: string) => d.scenarioOutline.includes(keyword)

/** Matches "Keyword:" at the start of a trimmed line, for any of the given keywords. */
export const startsWithTitleKeyword = (trimmed: string, keywords: readonly string[]) =>
  keywords.some((k) => trimmed.startsWith(k + ':'))

/**
 * Dialect to parse with: the "# language" header if present; otherwise the preferred dialect, unless the
 * first significant line is clearly another one (an English "Feature:" in the Spanish interface, say).
 */
export function detectDialect(source: string, preferred: string): string {
  const header = headerLanguage(source)
  if (header) return header
  const first = source.split(/\r?\n/).map((l) => l.trim()).find((l) => l !== '' && !l.startsWith('#') && !l.startsWith('@'))
  if (!first) return preferred
  for (const code of [preferred, 'en', 'es']) {
    if (startsWithTitleKeyword(first, getDialect(code).feature)) return code
  }
  return preferred
}

/** Reads the "# language: xx" header, as the parser does, before the first non-comment line. */
export function headerLanguage(source: string): string | undefined {
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim()
    if (line === '') continue
    const m = line.match(/^#\s*language\s*:\s*([a-zA-Z-_]+)\s*$/)
    if (m) return m[1]
    if (!line.startsWith('#')) return undefined
  }
  return undefined
}

/** "Scenario" / "Escenario" when the dialect has it (its first keyword may be "Example"), else the last synonym. */
export const scenarioKeyword = (d: Dialect): string =>
  d.scenario.find((k) => /scenario|escenario/i.test(k)) ?? d.scenario[d.scenario.length - 1]
