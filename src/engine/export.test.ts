import { practiceFeature } from '../data/examples'
import { toJsonReport, toMarkdownReport, toSarif } from './export'
import { lintGherkin } from './lint'

const result = lintGherkin(practiceFeature.es, undefined, 'es')
const clean = lintGherkin('Feature: F\n\n  Scenario: S\n    Given Ana has a card\n    When she pays\n    Then the order is confirmed\n')

describe('Markdown report', () => {
  const md = toMarkdownReport(result, 'login.feature', 'es', new Date('2026-11-29T12:00:00Z'))

  it('has a title, a summary and one row per finding', () => {
    expect(md).toContain('# Informe de revisión de Gherkin: login.feature')
    expect(md).toContain('2026-11-29')
    const rows = md.split('\n').filter((l) => /^\| \d+ \| (Error|Aviso|Sugerencia) \|/.test(l))
    expect(rows).toHaveLength(result.findings.length)
  })

  it('explains each rule that fired, once', () => {
    expect(md.match(/### Paso imperativo de interfaz/g)).toHaveLength(1)
    expect(md).toContain('```gherkin')
    expect(md).toContain('[Cucumber · Writing better Gherkin](https://cucumber.io/docs/bdd/better-gherkin/)')
  })

  it('says so when there is nothing to fix', () => {
    expect(toMarkdownReport(clean, 'ok.feature', 'en')).toContain('No findings')
  })
})

describe('JSON report', () => {
  it('keeps stable fields', () => {
    const json = JSON.parse(toJsonReport(result, 'login.feature', 'en'))
    expect(json.validSyntax).toBe(true)
    expect(json.summary.warnings).toBeGreaterThan(0)
    expect(json.findings[0]).toEqual(expect.objectContaining({ rule: expect.any(String), line: expect.any(Number), message: expect.any(String), fixable: expect.any(Boolean) }))
  })
})

describe('SARIF', () => {
  const sarif = JSON.parse(toSarif(result, 'features/login.feature', 'en'))
  const run = sarif.runs[0]

  it('is SARIF 2.1.0 with the rules that fired', () => {
    expect(sarif.version).toBe('2.1.0')
    expect(run.tool.driver.name).toBe('BDD Scenario Studio')
    const ids = run.tool.driver.rules.map((r: { id: string }) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('maps every finding to a rule index, a level and a location', () => {
    expect(run.results).toHaveLength(result.findings.length)
    for (const res of run.results) {
      expect(run.tool.driver.rules[res.ruleIndex].id).toBe(res.ruleId)
      expect(['error', 'warning', 'note']).toContain(res.level)
      expect(res.locations[0].physicalLocation.artifactLocation.uri).toBe('features/login.feature')
      expect(res.locations[0].physicalLocation.region.startLine).toBeGreaterThan(0)
    }
  })
})
