import { AstBuilder, GherkinClassicTokenMatcher, Parser, compile, dialects } from '@cucumber/gherkin'
import { IdGenerator, type GherkinDocument, type Pickle } from '@cucumber/messages'

/** A syntax error reported by the official Cucumber parser, 1-based like the parser itself. */
export interface ParseError {
  message: string
  line: number
  column: number
}

export type ParseResult =
  | { ok: true; document: GherkinDocument; pickles: readonly Pickle[]; language: string }
  | { ok: false; errors: ParseError[] }

const URI = 'studio.feature'

/** Dialect codes the parser knows, e.g. "en", "es", "pt". */
export const dialectCodes = Object.keys(dialects).sort()

interface RawError {
  message?: string
  location?: { line?: number; column?: number }
  errors?: RawError[]
}

const toParseError = (e: RawError): ParseError => ({
  // The parser prefixes messages with "(line:col): "; the location is reported separately.
  message: (e.message ?? 'Unknown parse error').replace(/^\(\d+:\d+\):\s*/, ''),
  line: e.location?.line ?? 1,
  column: e.location?.column ?? 1,
})

/**
 * Parses Gherkin with the official parser. A "# language: xx" header wins over
 * `defaultDialect`, exactly as in Cucumber. All syntax errors are collected, not only the first.
 */
export function parseGherkin(source: string, defaultDialect = 'en'): ParseResult {
  const newId = IdGenerator.incrementing()
  const parser = new Parser(new AstBuilder(newId), new GherkinClassicTokenMatcher(defaultDialect))
  try {
    const document = { ...parser.parse(source), uri: URI }
    const pickles = compile(document, URI, newId)
    return { ok: true, document, pickles, language: document.feature?.language ?? defaultDialect }
  } catch (err) {
    const raw = err as RawError
    const list = raw.errors?.length ? raw.errors : [raw]
    return { ok: false, errors: list.map(toParseError) }
  }
}
