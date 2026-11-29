import { getDialect, headerLanguage, startsWithTitleKeyword, stepKeywords, type Dialect } from './dialect'

/** Kind of each source line, as the formatter understood it. */
export type LineKind = 'blank' | 'comment' | 'tags' | 'keyword' | 'step' | 'table' | 'docstring' | 'text'

export interface FormatResult {
  text: string
  /** One entry per input line: its kind and its formatted text. Line count never changes. */
  lines: { kind: LineKind; original: string; formatted: string }[]
}

const INDENT = 2
const leading = (s: string) => s.length - s.replace(/^\s+/, '').length
const pad = (n: number) => ' '.repeat(n)

/** Splits a table row into raw cells, honouring \| and \\ escapes. Returns null if text follows the last pipe. */
export function splitRow(trimmed: string): string[] | null {
  const cells: string[] = []
  let cur = ''
  for (let i = 1; i < trimmed.length; i++) {
    const ch = trimmed[i]
    if (ch === '\\' && i + 1 < trimmed.length) {
      cur += ch + trimmed[i + 1]
      i++
    } else if (ch === '|') {
      cells.push(cur.trim())
      cur = ''
    } else cur += ch
  }
  return cur.trim() === '' ? cells : null
}

const width = (s: string) => [...s].length

function alignTable(rows: string[][]): string[] {
  const cols = Math.max(...rows.map((r) => r.length))
  const w = Array.from({ length: cols }, (_, c) => Math.max(...rows.map((r) => width(r[c] ?? ''))))
  return rows.map((r) => '| ' + r.map((cell, c) => cell + pad(w[c] - width(cell))).join(' | ') + ' |')
}

/**
 * Canonical layout: two-space indentation by structure, aligned tables, single spaces between tags,
 * no trailing whitespace. DocString content keeps its text exactly; only the block is re-indented.
 * The line count is preserved, so findings can point at original line numbers.
 */
export function formatGherkin(source: string, fallbackDialect = 'en'): FormatResult {
  const d: Dialect = getDialect(headerLanguage(source) ?? fallbackDialect)
  const steps = stepKeywords(d)
  const input = source.replace(/\r\n?/g, '\n').split('\n')
  const out: { kind: LineKind; original: string; formatted: string }[] = input.map((l) => ({ kind: 'text', original: l, formatted: l }))

  let inRule = false
  let blockIndent = 0 // indentation of the current Feature / Rule / Background / Scenario / Examples line
  let stepIndent = 0
  let inExamples = false
  let lastWasStepOrTable = false
  let doc: { delim: string; origCol: number; newCol: number } | null = null
  let pending: number[] = [] // comment and tag lines that take the indentation of the next significant line
  let table: { start: number; rows: string[][] } | null = null

  const flushTable = () => {
    if (!table) return
    const aligned = alignTable(table.rows)
    aligned.forEach((row, i) => {
      const line = out[table!.start + i]
      line.formatted = line.formatted.slice(0, leading(line.formatted)) + row
    })
    table = null
  }
  const settle = (indent: number) => {
    for (const i of pending) out[i].formatted = pad(indent) + out[i].formatted.trimStart()
    pending = []
  }

  input.forEach((line, i) => {
    const trimmed = line.trim()
    const o = out[i]

    if (doc) {
      o.kind = 'docstring'
      if (line.trimStart().startsWith(doc.delim)) {
        o.formatted = pad(doc.newCol) + trimmed
        doc = null
      } else {
        // Same rule as the parser: remove up to the opening delimiter's indentation, keep the rest verbatim.
        const content = doc.origCol > leading(line) ? line.trimStart() : line.slice(doc.origCol)
        o.formatted = content === '' ? '' : pad(doc.newCol) + content
      }
      return
    }

    const isRow = trimmed.startsWith('|')
    if (!isRow) flushTable()

    if (trimmed === '') {
      o.kind = 'blank'
      o.formatted = ''
      return
    }
    if (trimmed.startsWith('#')) {
      o.kind = 'comment'
      o.formatted = trimmed
      pending.push(i)
      return
    }
    if (trimmed.startsWith('@')) {
      o.kind = 'tags'
      o.formatted = trimmed.includes('#') ? trimmed : trimmed.split(/\s+/).join(' ')
      pending.push(i)
      return
    }
    if (isRow) {
      o.kind = 'table'
      // Examples tables hang from the Examples line; data tables hang from their step.
      const indent = !inExamples && lastWasStepOrTable ? stepIndent + INDENT : blockIndent + INDENT
      settle(indent)
      o.formatted = pad(indent) + trimmed
      const cells = splitRow(trimmed)
      if (cells) {
        if (!table) table = { start: i, rows: [] }
        if (table.start + table.rows.length !== i) {
          flushTable()
          table = { start: i, rows: [] }
        }
        table.rows.push(cells)
      } else flushTable()
      lastWasStepOrTable = true
      return
    }
    if (trimmed.startsWith('"""') || trimmed.startsWith('```')) {
      o.kind = 'docstring'
      const newCol = stepIndent + INDENT
      settle(newCol)
      doc = { delim: trimmed.slice(0, 3), origCol: leading(line), newCol }
      o.formatted = pad(newCol) + trimmed
      return
    }

    let indent: number | null = null
    if (startsWithTitleKeyword(trimmed, d.feature)) {
      inRule = false
      indent = 0
    } else if (startsWithTitleKeyword(trimmed, d.rule)) {
      inRule = true
      indent = INDENT
    } else if (startsWithTitleKeyword(trimmed, [...d.background, ...d.scenario, ...d.scenarioOutline])) {
      inExamples = false
      indent = inRule ? 2 * INDENT : INDENT
    } else if (startsWithTitleKeyword(trimmed, d.examples)) {
      inExamples = true
      indent = (inRule ? 2 * INDENT : INDENT) + INDENT
    }
    if (indent !== null) {
      o.kind = 'keyword'
      blockIndent = indent
      stepIndent = indent + INDENT
      lastWasStepOrTable = false
      settle(indent)
      o.formatted = pad(indent) + trimmed
      return
    }

    if (!inExamples && steps.some((k) => trimmed.startsWith(k))) {
      o.kind = 'step'
      stepIndent = blockIndent + INDENT
      settle(stepIndent)
      o.formatted = pad(stepIndent) + trimmed
      lastWasStepOrTable = true
      return
    }

    // Free text: a description under its keyword line.
    o.kind = 'text'
    settle(blockIndent + INDENT)
    o.formatted = pad(blockIndent + INDENT) + trimmed
    lastWasStepOrTable = false
  })
  flushTable()
  settle(0)

  let text = out.map((l) => l.formatted).join('\n')
  if (!text.endsWith('\n')) text += '\n'
  return { text, lines: out }
}
