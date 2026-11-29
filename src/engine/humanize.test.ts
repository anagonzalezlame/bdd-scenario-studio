import { humanizeParseError } from './humanize'
import { parseGherkin } from './parse'

/** First parser error for a source, humanized. */
const first = (src: string, lang: 'es' | 'en', dialect = 'en') => {
  const r = parseGherkin(src, dialect)
  if (r.ok) throw new Error('expected a syntax error')
  return humanizeParseError(r.errors[0].message, lang, r.errors[0].line)
}

describe('humanizeParseError', () => {
  it('explains a stray line inside a scenario', () => {
    expect(first('Feature: F\n  Scenario: S\n    Given a\n  this is not gherkin\n', 'es')).toBe(
      '«this is not gherkin» no es un paso ni una sección válida. Los pasos empiezan con Dado, Cuando, Entonces, Y o Pero.',
    )
  })

  it('suggests the language header when the keywords are in another language', () => {
    expect(first('Feature: F\n  Scenario: S\n    Given a\n', 'es', 'es')).toBe(
      '«Feature: F» está en otro idioma de Gherkin. Agregá «# language: en» en la primera línea.',
    )
  })

  it('explains a file that does not start with Feature', () => {
    expect(first('Scenario: S\n  Given a\n', 'en')).toBe('A .feature file starts with “Feature:”. Found “Scenario: S”.')
  })

  it('explains an unclosed doc string', () => {
    expect(first('Feature: F\n  Scenario: S\n    Given a\n      """\n      text\n', 'es')).toBe(
      'El archivo terminó sin cerrar un bloque de texto: falta el «"""» final.',
    )
  })

  it('explains rows with different cell counts', () => {
    expect(first('Feature: F\n  Scenario: S\n    Given a\n      | a | b |\n      | 1 |\n', 'en')).toMatch(/different numbers of cells/)
  })

  it('explains an unknown language', () => {
    expect(first('# language: xx\nFeature: F\n', 'es')).toBe('El idioma «xx» no existe en Gherkin. Probá con «es» o «en».')
  })

  it('never shows raw token names', () => {
    for (const src of ['Feature: F\n  Scenario: S\n    Given a\n  Examples:\n', 'Feature: F\n  Rule: R\n    Rule:\n', '@tag\n']) {
      const r = parseGherkin(src)
      if (r.ok) continue
      for (const e of r.errors) expect(humanizeParseError(e.message, 'es', e.line)).not.toMatch(/#[A-Z][a-zA-Z]+/)
    }
  })
})
