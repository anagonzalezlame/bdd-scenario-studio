import { StepKeywordType, type Background, type GherkinDocument, type Scenario, type Step } from '@cucumber/messages'
import { detectDialect, getDialect, givenKeyword, isOutlineKeyword, type Dialect } from './dialect'
import { formatGherkin } from './format'
import { compoundStep, imperativeUi, personOf, technicalDetail, vagueOutcome, type Person } from './heuristics'
import { parseGherkin, type ParseResult } from './parse'
import { RULES, defaultConfig, type Data, type LintConfig, type RuleId, type Severity } from './rules'

export type FixId = 'format' | 'conjunction' | 'background' | 'outline'

export interface Fix {
  id: FixId
  apply: (source: string) => string
}

export interface Finding {
  ruleId: RuleId
  severity: Severity
  /** 1-based line and column; `length` is the number of characters to highlight (0 = whole line). */
  line: number
  column: number
  length: number
  data: Data
  fix?: Fix
}

export interface LintResult {
  parse: ParseResult
  language: string
  findings: Finding[]
}

type Kind = 'context' | 'action' | 'outcome' | null

/** Context / action / outcome of each step; And, But and * take the kind of the step before them. */
export function effectiveKinds(steps: readonly Step[]): Kind[] {
  let prev: Kind = null
  return steps.map((s) => {
    const k: Kind =
      s.keywordType === StepKeywordType.CONTEXT
        ? 'context'
        : s.keywordType === StepKeywordType.ACTION
          ? 'action'
          : s.keywordType === StepKeywordType.OUTCOME
            ? 'outcome'
            : prev
    prev = k
    return k
  })
}

interface Container {
  background?: Background
  scenarios: Scenario[]
}

function containers(doc: GherkinDocument): Container[] {
  const f = doc.feature
  if (!f) return []
  const top: Container = { scenarios: [] }
  const out = [top]
  for (const c of f.children) {
    if (c.background) top.background = c.background
    else if (c.scenario) top.scenarios.push(c.scenario)
    else if (c.rule) {
      const r: Container = { scenarios: [] }
      for (const rc of c.rule.children) {
        if (rc.background) r.background = rc.background
        else if (rc.scenario) r.scenarios.push(rc.scenario)
      }
      out.push(r)
    }
  }
  return out
}

/** Columns are optional in the AST; the parser always sets them for the nodes used here. */
const col = (l: { column?: number }) => l.column ?? 1

const PLACEHOLDER = /<([^<>]+)>/g
const placeholders = (text: string | undefined) => [...(text ?? '').matchAll(PLACEHOLDER)].map((m) => m[1])

function stepPlaceholders(step: Step): string[] {
  const names = placeholders(step.text)
  if (step.docString) names.push(...placeholders(step.docString.content), ...placeholders(step.docString.mediaType))
  step.dataTable?.rows.forEach((r) => r.cells.forEach((c) => names.push(...placeholders(c.value))))
  return names
}

const argKey = (s: Step) => JSON.stringify([s.docString?.content ?? null, s.dataTable?.rows.map((r) => r.cells.map((c) => c.value)) ?? null])
const tagKey = (s: Scenario) => s.tags.map((t) => t.name).join(' ')
const isBlankOrComment = (line: string | undefined) => line === undefined || line.trim() === '' || line.trim().startsWith('#')

/** Line where a scenario's block starts (its first tag, or the keyword). */
const firstLine = (s: { tags?: readonly { location: { line: number } }[]; location: { line: number } }) =>
  s.tags?.[0]?.location.line ?? s.location.line

/** Literal values that can become Examples columns: quoted strings and numbers. */
const LITERAL = /"[^"]*"|'[^']*'|\d+(?:[.,]\d+)*/g

// ---------------------------------------------------------------------------------------------

export function lintGherkin(source: string, config: LintConfig = defaultConfig, defaultDialect = 'en'): LintResult {
  const parse = parseGherkin(source, detectDialect(source, defaultDialect))
  const findings: Finding[] = []
  const on = (id: RuleId) => !config.disabled.includes(id)
  const add = (ruleId: RuleId, line: number, column: number, data: Data = {}, fix?: Fix, length = 0) => {
    if (on(ruleId)) findings.push({ ruleId, severity: RULES[ruleId].severity, line, column, length, data, fix })
  }

  if (!parse.ok) {
    parse.errors.forEach((e) => add('syntax-error', e.line, e.column, { message: e.message, line: e.line }))
    return { parse, language: detectDialect(source, defaultDialect), findings }
  }

  const { document: doc, language } = parse
  const d = getDialect(language)
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const conts = containers(doc)
  const all = conts.flatMap((c) => c.scenarios)

  // Starts of every block, to know where a scenario ends.
  const starts = [
    ...all.map(firstLine),
    ...conts.map((c) => c.background).filter((b): b is Background => !!b).map((b) => b.location.line),
    ...(doc.feature?.children.filter((c) => c.rule).map((c) => firstLine(c.rule!)) ?? []),
  ].sort((a, b) => a - b)
  const blockEnd = (s: Scenario) => {
    let end = (starts.find((l) => l > firstLine(s)) ?? lines.length + 1) - 1
    while (end > s.location.line && isBlankOrComment(lines[end - 1])) end--
    return end
  }
  const stepEnd = (s: Scenario, i: number) => {
    const next = [s.steps[i + 1]?.location.line, ...s.examples.map(firstLine), blockEnd(s) + 1].filter((n): n is number => !!n)
    let end = Math.min(...next) - 1
    while (end > s.steps[i].location.line && isBlankOrComment(lines[end - 1])) end--
    return end
  }
  /** Column and length of `match` inside the step's line, for precise highlighting. */
  const locate = (step: Step, match: string) => {
    const idx = lines[step.location.line - 1].indexOf(match, col(step.location) - 1)
    return idx < 0 ? { column: col(step.location), length: 0 } : { column: idx + 1, length: match.length }
  }

  // --- structure ---------------------------------------------------------------------------
  if (!doc.feature || all.length === 0) add('empty-feature', doc.feature?.location.line ?? 1, 1)

  const seen = new Map<string, number>()
  for (const s of all) {
    const key = s.name.trim().toLowerCase()
    if (!key) continue
    if (seen.has(key)) add('duplicate-scenario-name', s.location.line, col(s.location), { name: s.name.trim(), first: seen.get(key)! })
    else seen.set(key, s.location.line)
  }

  // --- each scenario -------------------------------------------------------------------------
  for (const s of all) {
    if (s.steps.length === 0) {
      add('empty-scenario', s.location.line, col(s.location), { name: s.name.trim() })
    } else {
      const kinds = effectiveKinds(s.steps)
      const first = s.steps[0]
      if (first.keywordType === StepKeywordType.CONJUNCTION) {
        add('starts-with-conjunction', first.location.line, col(first.location), { keyword: first.keyword.trim() }, conjunctionFix(d, first), first.keyword.trim().length)
      }
      const lateGiven = s.steps.findIndex((st, i) => st.keywordType === StepKeywordType.CONTEXT && kinds.slice(0, i).some((k) => k === 'action' || k === 'outcome'))
      if (lateGiven >= 0) {
        const st = s.steps[lateGiven]
        add('given-after-action', st.location.line, col(st.location), {}, undefined, st.keyword.trim().length)
      }
      const actions = s.steps.filter((_, i) => kinds[i] === 'action')
      if (actions.length > 1) add('multiple-actions', actions[1].location.line, col(actions[1].location), { count: actions.length })
      const hasUnknown = s.steps.some((st) => st.keywordType === StepKeywordType.UNKNOWN)
      if (!kinds.includes('outcome') && !hasUnknown) add('missing-outcome', s.location.line, col(s.location))
      if (s.steps.length > config.maxSteps) add('too-many-steps', s.location.line, col(s.location), { count: s.steps.length, max: config.maxSteps })

      s.steps.forEach((st, i) => {
        const tech = technicalDetail(st.text)
        if (tech) {
          const at = locate(st, tech.match)
          add('technical-detail', st.location.line, at.column, { match: tech.match, kind: tech.kind ?? '' }, undefined, at.length)
        }
        const ui = imperativeUi(st.text)
        if (ui) {
          const at = locate(st, ui.match)
          add('imperative-ui-step', st.location.line, at.column, { match: ui.match }, undefined, at.length)
        }
        if (kinds[i] === 'outcome') {
          const v = vagueOutcome(st.text)
          if (v) {
            const at = locate(st, v.match)
            add('vague-outcome', st.location.line, at.column, { match: v.match }, undefined, at.length)
          }
        }
        if (kinds[i] === 'action') {
          const c = compoundStep(st.text)
          if (c) {
            const at = locate(st, c.match)
            add('compound-step', st.location.line, at.column, { match: c.match }, undefined, at.length)
          }
        }
      })
    }

    // --- outlines ---
    if (s.examples.length === 0) {
      if (isOutlineKeyword(d, s.keyword)) add('outline-without-examples', s.location.line, col(s.location))
      continue
    }
    const used = new Set([...placeholders(s.name), ...s.steps.flatMap(stepPlaceholders)])
    let rows = 0
    for (const ex of s.examples) {
      if (!ex.tableHeader) {
        add('outline-without-examples', ex.location.line, col(ex.location))
        continue
      }
      rows += ex.tableBody.length
      const header = new Set(ex.tableHeader.cells.map((c) => c.value))
      const reported = new Set<string>()
      for (const st of s.steps) {
        for (const name of stepPlaceholders(st)) {
          if (header.has(name) || reported.has(name)) continue
          reported.add(name)
          const at = locate(st, `<${name}>`)
          add('unknown-placeholder', st.location.line, at.column, { name }, undefined, at.length)
        }
      }
      for (const cell of ex.tableHeader.cells) {
        if (!used.has(cell.value)) add('unused-example-column', cell.location.line, col(cell.location), { name: cell.value }, undefined, cell.value.length)
      }
    }
    if (rows === 1) add('single-example-row', s.location.line, col(s.location))
  }

  // --- backgrounds and shared context ---------------------------------------------------------
  conts.forEach((c, ci) => {
    if (c.background) {
      const kinds = effectiveKinds(c.background.steps)
      c.background.steps.forEach((st, i) => {
        if (kinds[i] === 'action' || kinds[i] === 'outcome') add('background-with-action', st.location.line, col(st.location), {}, undefined, st.keyword.trim().length)
      })
      // A feature-level background also applies to the scenarios inside rules.
      const reach = ci === 0 ? all.length : c.scenarios.length
      if (reach === 1) add('background-single-scenario', c.background.location.line, col(c.background.location))
    } else if (c.scenarios.length >= 2) {
      const k = commonPrefix(c.scenarios)
      if (k > 0) {
        const s0 = c.scenarios[0]
        add('common-givens', s0.steps[0].location.line, col(s0.steps[0].location), { scenarios: c.scenarios.length, steps: k }, backgroundFix(d, c.scenarios, k, stepEnd))
      }
    }

    for (const group of nearDuplicates(c.scenarios)) {
      const s0 = group[0]
      add('near-duplicate-scenarios', s0.location.line, col(s0.location), { count: group.length }, outlineFix(d, language, group, blockEnd))
    }
  })

  // --- grammatical person, once per document ----------------------------------------------------
  let baseline: Person = null
  const allSteps = conts.flatMap((c) => [...(c.background?.steps ?? []), ...c.scenarios.flatMap((s) => s.steps)]).sort((a, b) => a.location.line - b.location.line)
  for (const st of allSteps) {
    const p = personOf(st.text)
    if (!p) continue
    if (!baseline) baseline = p
    else if (p !== baseline) {
      add('person-mix', st.location.line, col(st.location))
      break
    }
  }

  // --- formatting --------------------------------------------------------------------------------
  const formatted = formatGherkin(source, language)
  const formatFix: Fix = { id: 'format', apply: (src) => formatGherkin(src, language).text }
  let tableReported = -1
  formatted.lines.forEach((l, i) => {
    if (l.original === l.formatted) return
    const line = i + 1
    const lead = (x: string) => x.length - x.trimStart().length
    if (l.kind === 'table') {
      // One finding per table, on its first unaligned row.
      if (l.original.trim() !== l.formatted.trim()) {
        if (tableReported !== i - 1) add('format-table', line, 1, {}, formatFix)
        tableReported = i
        return
      }
      tableReported = i
    }
    if (l.kind === 'tags' && l.original.trim() !== l.formatted.trim()) add('format-tags', line, lead(l.original) + 1, {}, formatFix)
    if (l.kind !== 'docstring' && /\s$/.test(l.original)) add('format-trailing-space', line, l.original.trimEnd().length + 1, {}, formatFix, l.original.length - l.original.trimEnd().length)
    const isDocContent = l.kind === 'docstring' && !/^\s*("""|```)/.test(l.original)
    if (!isDocContent && l.original.trim() !== '' && lead(l.original) !== lead(l.formatted)) {
      add('format-indentation', line, 1, { actual: lead(l.original), expected: lead(l.formatted) }, formatFix, lead(l.original))
    }
  })

  findings.sort((a, b) => a.line - b.line || a.column - b.column)
  return { parse, language, findings }
}

// --- shared-context detection -----------------------------------------------------------------

/** Number of leading context steps all scenarios share. Steps with placeholders cannot move to a Background. */
function commonPrefix(scenarios: Scenario[]): number {
  const kindsList = scenarios.map((s) => effectiveKinds(s.steps))
  let k = 0
  for (;;) {
    const ref = scenarios[0].steps[k]
    if (!ref || kindsList[0][k] !== 'context' || ref.text.includes('<')) break
    const ok = scenarios.every((s, i) => {
      const st = s.steps[k]
      return st && kindsList[i][k] === 'context' && st.text === ref.text && argKey(st) === argKey(ref) && s.steps.length > k + 1
    })
    if (!ok) break
    k++
  }
  return k
}

function nearDuplicates(scenarios: Scenario[]): Scenario[][] {
  const groups = new Map<string, Scenario[]>()
  for (const s of scenarios) {
    if (s.examples.length > 0 || s.steps.length < 2 || s.steps.some((st) => st.docString || st.dataTable)) continue
    const kinds = effectiveKinds(s.steps)
    if (!s.steps.some((st) => (st.text.match(LITERAL) ?? []).length > 0)) continue
    const sig = tagKey(s) + '\u0000' + s.steps.map((st, i) => `${kinds[i]}|${st.keyword}|${st.text.replace(LITERAL, (m) => (m[0] === '"' || m[0] === "'" ? m[0] + '§' + m[0] : '§'))}`).join('\n')
    groups.set(sig, [...(groups.get(sig) ?? []), s])
  }
  return [...groups.values()].filter((g) => {
    if (g.length < 2) return false
    const vals = g.map((s) => s.steps.flatMap((st) => st.text.match(LITERAL) ?? []).join('\u0000'))
    return new Set(vals).size > 1
  })
}

// --- quick fixes --------------------------------------------------------------------------------

const splitLines = (src: string) => src.replace(/\r\n?/g, '\n').split('\n')

function conjunctionFix(d: Dialect, step: Step): Fix {
  return {
    id: 'conjunction',
    apply: (src) => {
      const lines = splitLines(src)
      const i = step.location.line - 1
      const at = col(step.location) - 1
      lines[i] = lines[i].slice(0, at) + givenKeyword(d) + lines[i].slice(at + step.keyword.length)
      return lines.join('\n')
    },
  }
}

function backgroundFix(d: Dialect, scenarios: Scenario[], k: number, stepEnd: (s: Scenario, i: number) => number): Fix {
  return {
    id: 'background',
    apply: (src) => {
      const lines = splitLines(src)
      const s0 = scenarios[0]
      const body = lines.slice(s0.steps[0].location.line - 1, stepEnd(s0, k - 1))
      for (const s of [...scenarios].sort((a, b) => b.location.line - a.location.line)) {
        const next = s.steps[k]
        if (next.keywordType === StepKeywordType.CONJUNCTION) {
          const i = next.location.line - 1
          const at = col(next.location) - 1
          lines[i] = lines[i].slice(0, at) + givenKeyword(d) + lines[i].slice(at + next.keyword.length)
        }
        const from = s.steps[0].location.line - 1
        lines.splice(from, stepEnd(s, k - 1) - from)
      }
      const indent = ' '.repeat(col(s0.location) - 1)
      lines.splice(firstLine(s0) - 1, 0, `${indent}${d.background[0]}:`, ...body, '')
      return lines.join('\n')
    },
  }
}

const escapeCell = (v: string) => v.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\n/g, '\\n')

function outlineFix(d: Dialect, language: string, group: Scenario[], blockEnd: (s: Scenario) => number): Fix {
  return {
    id: 'outline',
    apply: (src) => {
      const lines = splitLines(src)
      const es = language === 'es'
      const literals = group.map((s) => s.steps.map((st) => st.text.match(LITERAL) ?? []))
      const flat = literals.map((l) => l.flat())
      const varying = flat[0].map((_, i) => new Set(flat.map((f) => f[i])).size > 1)
      const names: string[] = []
      let n = 0
      varying.forEach((v) => names.push(v ? `${es ? 'valor' : 'value'}${++n}` : ''))
      const nameCol = es ? 'escenario' : 'scenario'
      const unquote = (v: string) => (v[0] === '"' || v[0] === "'" ? v.slice(1, -1) : v)

      const s0 = group[0]
      const indent = ' '.repeat(col(s0.location) - 1)
      const tagLines = s0.tags.length ? lines.slice(firstLine(s0) - 1, s0.location.line - 1) : []
      let pos = 0
      const stepLines = s0.steps.map((st) => {
        const text = st.text.replace(LITERAL, (m) => {
          const i = pos++
          if (!varying[i]) return m
          return m[0] === '"' || m[0] === "'" ? `${m[0]}<${names[i]}>${m[0]}` : `<${names[i]}>`
        })
        return `${indent}  ${st.keyword}${text}`
      })
      const header = [nameCol, ...names.filter(Boolean)]
      const rows = group.map((s, gi) => [escapeCell(s.name.trim()), ...flat[gi].filter((_, i) => varying[i]).map((v) => escapeCell(unquote(v)))])
      const widths = header.map((_, c) => Math.max(...[header, ...rows].map((r) => [...r[c]].length)))
      const row = (r: string[]) => `${indent}    | ${r.map((v, c) => v + ' '.repeat(widths[c] - [...v].length)).join(' | ')} |`
      const outline = [
        ...tagLines,
        `${indent}${d.scenarioOutline[0]}: <${nameCol}>`,
        ...stepLines,
        '',
        `${indent}  ${d.examples[0]}:`,
        row(header),
        ...rows.map(row),
      ]

      const sorted = [...group].sort((a, b) => b.location.line - a.location.line)
      for (const s of sorted) {
        const from = firstLine(s) - 1
        const to = blockEnd(s)
        if (s === s0) lines.splice(from, to - from, ...outline)
        else {
          lines.splice(from, to - from)
          while (lines[from] !== undefined && lines[from].trim() === '' && (from === 0 || lines[from - 1].trim() === '')) lines.splice(from, 1)
        }
      }
      return lines.join('\n')
    },
  }
}
