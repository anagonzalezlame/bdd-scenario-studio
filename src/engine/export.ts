import type { LintResult } from './lint'
import { RULES, type RuleId, type Severity } from './rules'
import type { Lang } from './types'

export const TOOL = {
  name: 'BDD Scenario Studio',
  version: '1.0.0',
  uri: 'https://github.com/anagonzalezlame/bdd-scenario-studio',
}

const SEVERITY: Record<Lang, Record<Severity, string>> = {
  es: { error: 'Error', warning: 'Aviso', info: 'Sugerencia' },
  en: { error: 'Error', warning: 'Warning', info: 'Suggestion' },
}

const message = (f: LintResult['findings'][number], lang: Lang) => RULES[f.ruleId].message[lang](f.data)
const usedRules = (r: LintResult): RuleId[] => [...new Set(r.findings.map((f) => f.ruleId))]
const count = (r: LintResult, s: Severity) => r.findings.filter((f) => f.severity === s).length
const mdCell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ')

/** Human-readable lint report: summary, findings table and the explanation of each rule that fired. */
export function toMarkdownReport(r: LintResult, file: string, lang: Lang, date = new Date()): string {
  const es = lang === 'es'
  const sev = SEVERITY[lang]
  const lines = [
    `# ${es ? 'Informe de revisión de Gherkin' : 'Gherkin review report'}: ${file}`,
    '',
    `${es ? 'Generado con' : 'Generated with'} [${TOOL.name}](${TOOL.uri}) · ${date.toISOString().slice(0, 10)} · ${es ? 'idioma' : 'language'}: \`${r.language}\``,
    '',
    `| ${sev.error} | ${sev.warning} | ${sev.info} |`,
    '| ---: | ---: | ---: |',
    `| ${count(r, 'error')} | ${count(r, 'warning')} | ${count(r, 'info')} |`,
    '',
  ]
  if (r.findings.length === 0) {
    lines.push(es ? 'Sin hallazgos: el documento cumple todas las reglas activas.' : 'No findings: the document follows every active rule.', '')
    return lines.join('\n')
  }
  lines.push(
    `## ${es ? 'Hallazgos' : 'Findings'}`,
    '',
    `| ${es ? 'Línea' : 'Line'} | ${es ? 'Severidad' : 'Severity'} | ${es ? 'Regla' : 'Rule'} | ${es ? 'Detalle' : 'Detail'} |`,
    '| ---: | --- | --- | --- |',
    ...r.findings.map((f) => `| ${f.line} | ${sev[f.severity]} | ${mdCell(RULES[f.ruleId].title[lang])} | ${mdCell(message(f, lang))} |`),
    '',
    `## ${es ? 'Por qué importa cada regla' : 'Why each rule matters'}`,
    '',
  )
  for (const id of usedRules(r)) {
    const rule = RULES[id]
    lines.push(
      `### ${rule.title[lang]} (\`${id}\`)`,
      '',
      rule.rationale[lang],
      '',
      `${es ? 'Antes' : 'Before'}:`,
      '',
      '```gherkin',
      rule.bad[lang],
      '```',
      '',
      `${es ? 'Después' : 'After'}:`,
      '',
      '```gherkin',
      rule.good[lang],
      '```',
      '',
      `${es ? 'Referencias' : 'References'}: ${rule.refs.map((x) => `[${x.label}](${x.url})`).join(' · ')}`,
      '',
    )
  }
  return lines.join('\n')
}

/** Machine-readable report, stable field names for scripts. */
export function toJsonReport(r: LintResult, file: string, lang: Lang): string {
  return JSON.stringify(
    {
      tool: { name: TOOL.name, version: TOOL.version },
      file,
      language: r.language,
      validSyntax: r.parse.ok,
      summary: { errors: count(r, 'error'), warnings: count(r, 'warning'), suggestions: count(r, 'info') },
      findings: r.findings.map((f) => ({
        rule: f.ruleId,
        title: RULES[f.ruleId].title[lang],
        severity: f.severity,
        line: f.line,
        column: f.column,
        message: message(f, lang),
        fixable: !!f.fix,
      })),
    },
    null,
    2,
  )
}

const SARIF_LEVEL: Record<Severity, 'error' | 'warning' | 'note'> = { error: 'error', warning: 'warning', info: 'note' }

/** SARIF 2.1.0, the format GitHub code scanning reads, so findings show up on pull requests. */
export function toSarif(r: LintResult, file: string, lang: Lang): string {
  const ids = usedRules(r)
  return JSON.stringify(
    {
      $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
      version: '2.1.0',
      runs: [
        {
          tool: {
            driver: {
              name: TOOL.name,
              version: TOOL.version,
              informationUri: TOOL.uri,
              rules: ids.map((id) => ({
                id,
                name: id.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase()),
                shortDescription: { text: RULES[id].title[lang] },
                fullDescription: { text: RULES[id].rationale[lang] },
                helpUri: RULES[id].refs[0]?.url,
                defaultConfiguration: { level: SARIF_LEVEL[RULES[id].severity] },
              })),
            },
          },
          results: r.findings.map((f) => ({
            ruleId: f.ruleId,
            ruleIndex: ids.indexOf(f.ruleId),
            level: SARIF_LEVEL[f.severity],
            message: { text: message(f, lang) },
            locations: [
              {
                physicalLocation: {
                  artifactLocation: { uri: file },
                  region: { startLine: f.line, startColumn: f.column, ...(f.length > 0 ? { endColumn: f.column + f.length } : {}) },
                },
              },
            ],
          })),
        },
      ],
    },
    null,
    2,
  )
}
