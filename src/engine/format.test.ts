import { formatGherkin, splitRow } from './format'

describe('formatGherkin', () => {
  it('indents by structure, aligns tables and trims trailing spaces', () => {
    const src = [
      'Feature: Discounts   ',
      'Scenario Outline: Apply a coupon',
      '      Given a cart of <amount>',
      '  When  the coupon <code> is applied',
      ' Then the total is <total>',
      'Examples:',
      '| amount | code | total |',
      '|100|SAVE10|90|',
      '',
    ].join('\n')
    expect(formatGherkin(src).text).toBe(
      [
        'Feature: Discounts',
        '  Scenario Outline: Apply a coupon',
        '    Given a cart of <amount>',
        '    When  the coupon <code> is applied',
        '    Then the total is <total>',
        '    Examples:',
        '      | amount | code   | total |',
        '      | 100    | SAVE10 | 90    |',
        '',
      ].join('\n'),
    )
  })

  it('puts tags and comments at the indentation of what they annotate', () => {
    const src = 'Feature: F\n@smoke    @fast\n# why\nScenario: S\nGiven x\n'
    expect(formatGherkin(src).text).toBe('Feature: F\n  @smoke @fast\n  # why\n  Scenario: S\n    Given x\n')
  })

  it('nests everything inside a Rule one level deeper', () => {
    const src = 'Feature: F\nRule: R\nBackground:\nGiven a\nScenario: S\nThen b\n'
    expect(formatGherkin(src).text).toBe('Feature: F\n  Rule: R\n    Background:\n      Given a\n    Scenario: S\n      Then b\n')
  })

  it('re-indents a DocString without touching its content', () => {
    const src = 'Feature: F\n  Scenario: S\n    Given a payload\n        """json\n        {\n          "a": 1  \n        }\n        """\n'
    expect(formatGherkin(src).text).toBe('Feature: F\n  Scenario: S\n    Given a payload\n      """json\n      {\n        "a": 1  \n      }\n      """\n')
  })

  it('formats Spanish keywords from the language header', () => {
    const src = '# language: es\nCaracterística: F\nEscenario: S\nDado que x\nY que y\n'
    expect(formatGherkin(src).text).toBe('# language: es\nCaracterística: F\n  Escenario: S\n    Dado que x\n    Y que y\n')
  })

  it('keeps the number of lines so findings can point at the original source', () => {
    const src = 'Feature: F\n\n\n  Scenario: S\n    Given x'
    expect(formatGherkin(src).lines).toHaveLength(5)
  })
})

describe('splitRow', () => {
  it('honours escaped pipes', () => {
    expect(splitRow('| a \\| b | c |')).toEqual(['a \\| b', 'c'])
  })
  it('refuses rows with text after the last pipe', () => {
    expect(splitRow('| a | b')).toBeNull()
  })
})
