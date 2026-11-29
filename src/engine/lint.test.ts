import { exampleFeature } from '../data/examples'
import { lintGherkin } from './lint'
import { parseGherkin } from './parse'
import { RULE_IDS, defaultConfig, type RuleId } from './rules'

const ids = (src: string) => lintGherkin(src).findings.map((f) => f.ruleId)
const scenario = (steps: string, name = 'Pay with a saved card') => `Feature: Checkout\n\n  Scenario: ${name}\n${steps}\n`
const es = (body: string) => `# language: es\nCaracterística: Pago\n\n${body}\n`

const CLEAN = scenario('    Given Ana has a saved card\n    When she pays for the cart\n    Then the order is confirmed')

/** Each rule: a source that must trigger it, and a close variant that must not. */
const CASES: Record<Exclude<RuleId, never>, { fires: string; clean: string }> = {
  'syntax-error': { fires: scenario('    Given a\n  not gherkin'), clean: CLEAN },
  'empty-feature': { fires: 'Feature: Checkout\n', clean: CLEAN },
  'empty-scenario': { fires: 'Feature: F\n\n  Scenario: Nothing yet\n', clean: CLEAN },
  'duplicate-scenario-name': {
    fires: 'Feature: F\n\n  Scenario: Pay\n    Given a\n    When b\n    Then c\n\n  Scenario: pay\n    Given d\n    When e\n    Then f\n',
    clean: 'Feature: F\n\n  Scenario: Pay\n    Given a\n    When b\n    Then c\n\n  Scenario: Refund\n    Given d\n    When e\n    Then f\n',
  },
  'starts-with-conjunction': { fires: scenario('    And Ana has a saved card\n    When she pays\n    Then it is confirmed'), clean: CLEAN },
  'given-after-action': {
    fires: scenario('    Given a cart\n    When she pays\n    Then the order is confirmed\n    Given the order is shipped'),
    clean: CLEAN,
  },
  'multiple-actions': { fires: scenario('    Given a cart\n    When she applies a coupon\n    And she pays\n    Then the order is confirmed'), clean: CLEAN },
  'missing-outcome': { fires: scenario('    Given a cart\n    When she pays'), clean: CLEAN },
  'too-many-steps': {
    fires: scenario('    Given a\n    And b\n    And c\n    When d\n    Then e\n    And f'),
    clean: scenario('    Given a\n    And b\n    When d\n    Then e\n    And f'),
  },
  'outline-without-examples': {
    fires: 'Feature: F\n\n  Scenario Outline: Discount\n    Given a cart of <amount>\n    When she pays\n    Then it is confirmed\n',
    clean: 'Feature: F\n\n  Scenario Outline: Discount\n    Given a cart of <amount>\n    When she pays\n    Then it is confirmed\n\n    Examples:\n      | amount |\n      | 100    |\n      | 200    |\n',
  },
  'unknown-placeholder': {
    fires: 'Feature: F\n\n  Scenario Outline: D\n    Given a cart of <amount>\n    When she pays\n    Then the total is <total>\n\n    Examples:\n      | amount |\n      | 100    |\n      | 200    |\n',
    clean: 'Feature: F\n\n  Scenario Outline: D\n    Given a cart of <amount>\n    When she pays\n    Then the total is <total>\n\n    Examples:\n      | amount | total |\n      | 100    | 90    |\n      | 200    | 180   |\n',
  },
  'unused-example-column': {
    fires: 'Feature: F\n\n  Scenario Outline: D\n    Given a cart of <amount>\n    When she pays\n    Then it is confirmed\n\n    Examples:\n      | amount | currency |\n      | 100    | UYU      |\n      | 200    | USD      |\n',
    clean: 'Feature: F\n\n  Scenario Outline: D\n    Given a cart of <amount> <currency>\n    When she pays\n    Then it is confirmed\n\n    Examples:\n      | amount | currency |\n      | 100    | UYU      |\n      | 200    | USD      |\n',
  },
  'single-example-row': {
    fires: 'Feature: F\n\n  Scenario Outline: D\n    Given a cart of <amount>\n    When she pays\n    Then it is confirmed\n\n    Examples:\n      | amount |\n      | 100    |\n',
    clean: 'Feature: F\n\n  Scenario Outline: D\n    Given a cart of <amount>\n    When she pays\n    Then it is confirmed\n\n    Examples:\n      | amount |\n      | 100    |\n      | 200    |\n',
  },
  'background-with-action': {
    fires: 'Feature: F\n\n  Background:\n    Given a user\n    When she logs in\n\n  Scenario: A\n    When she pays\n    Then it is confirmed\n\n  Scenario: B\n    When she refunds\n    Then it is refunded\n',
    clean: 'Feature: F\n\n  Background:\n    Given a logged-in user\n\n  Scenario: A\n    When she pays\n    Then it is confirmed\n\n  Scenario: B\n    When she refunds\n    Then it is refunded\n',
  },
  'background-single-scenario': {
    fires: 'Feature: F\n\n  Background:\n    Given a logged-in user\n\n  Scenario: A\n    When she pays\n    Then it is confirmed\n',
    clean: 'Feature: F\n\n  Background:\n    Given a logged-in user\n\n  Scenario: A\n    When she pays\n    Then it is confirmed\n\n  Scenario: B\n    When she refunds\n    Then it is refunded\n',
  },
  'common-givens': {
    fires: 'Feature: F\n\n  Scenario: A\n    Given a registered user\n    When she pays\n    Then it is confirmed\n\n  Scenario: B\n    Given a registered user\n    When she refunds\n    Then it is refunded\n',
    clean: 'Feature: F\n\n  Scenario: A\n    Given a registered user\n    When she pays\n    Then it is confirmed\n\n  Scenario: B\n    Given a guest\n    When she refunds\n    Then it is refunded\n',
  },
  'near-duplicate-scenarios': {
    fires: 'Feature: F\n\n  Scenario: Small cart\n    Given a cart of 100 pesos\n    When she pays\n    Then she is charged "100"\n\n  Scenario: Big cart\n    Given a cart of 5000 pesos\n    When she pays\n    Then she is charged "5000"\n',
    clean: 'Feature: F\n\n  Scenario: Small cart\n    Given a cart of 100 pesos\n    When she pays\n    Then she is charged "100"\n\n  Scenario: Refund\n    Given a paid order of 5000 pesos\n    When she asks for a refund\n    Then she gets "5000" back\n',
  },
  'imperative-ui-step': {
    fires: scenario('    Given Ana has a saved card\n    When she clicks on the Pay button\n    Then the order is confirmed'),
    clean: CLEAN,
  },
  'technical-detail': {
    fires: scenario('    Given Ana has a saved card\n    When she pays for the cart\n    Then #order-status shows "Paid"'),
    clean: CLEAN,
  },
  'vague-outcome': { fires: scenario('    Given Ana has a saved card\n    When she pays for the cart\n    Then the payment works correctly'), clean: CLEAN },
  'compound-step': { fires: scenario('    Given Ana has a saved card\n    When she adds the item and then pays\n    Then the order is confirmed'), clean: CLEAN },
  'person-mix': { fires: scenario('    Given I have a saved card\n    When the user pays for the cart\n    Then the order is confirmed'), clean: CLEAN },
  'format-indentation': { fires: scenario('      Given Ana has a saved card\n    When she pays for the cart\n    Then the order is confirmed'), clean: CLEAN },
  'format-trailing-space': { fires: scenario('    Given Ana has a saved card   \n    When she pays for the cart\n    Then the order is confirmed'), clean: CLEAN },
  'format-table': {
    fires: 'Feature: F\n\n  Scenario Outline: D\n    Given a cart of <amount>\n    When she pays\n    Then it is confirmed\n\n    Examples:\n      |amount|\n      | 100 |\n      | 200 |\n',
    clean: CASES_CLEAN_OUTLINE(),
  },
  'format-tags': { fires: 'Feature: F\n\n  @smoke    @pay\n  Scenario: A\n    Given a\n    When b\n    Then c\n', clean: 'Feature: F\n\n  @smoke @pay\n  Scenario: A\n    Given a\n    When b\n    Then c\n' },
}

function CASES_CLEAN_OUTLINE() {
  return 'Feature: F\n\n  Scenario Outline: D\n    Given a cart of <amount>\n    When she pays\n    Then it is confirmed\n\n    Examples:\n      | amount |\n      | 100    |\n      | 200    |\n'
}

describe('every rule', () => {
  it('has a test case', () => {
    expect(Object.keys(CASES).sort()).toEqual([...RULE_IDS].sort())
  })

  for (const id of RULE_IDS) {
    it(`${id}: fires on the bad example and not on the good one`, () => {
      expect(ids(CASES[id].fires)).toContain(id)
      expect(ids(CASES[id].clean)).not.toContain(id)
    })
  }
})

describe('lintGherkin', () => {
  it('reports nothing for well-written scenarios, including the built-in examples', () => {
    expect(ids(CLEAN)).toEqual([])
    expect(ids(exampleFeature.en)).toEqual([])
    expect(ids(exampleFeature.es)).toEqual([])
  })

  it('works on Spanish keywords', () => {
    const src = es('  Escenario: Pagar\n    Y que Ana tiene una tarjeta\n    Cuando hace clic en el botón Pagar\n    Entonces todo funciona correctamente')
    expect(ids(src)).toEqual(expect.arrayContaining(['starts-with-conjunction', 'imperative-ui-step', 'vague-outcome']))
  })

  it('can switch rules off and tune the step limit', () => {
    const src = CASES['too-many-steps'].fires
    expect(lintGherkin(src, { ...defaultConfig, disabled: ['too-many-steps'] }).findings.map((f) => f.ruleId)).not.toContain('too-many-steps')
    expect(lintGherkin(src, { ...defaultConfig, maxSteps: 8 }).findings.map((f) => f.ruleId)).not.toContain('too-many-steps')
  })

  it('points at the offending text', () => {
    const f = lintGherkin(CASES['technical-detail'].fires).findings.find((x) => x.ruleId === 'technical-detail')!
    expect(f).toMatchObject({ line: 6, column: 10, length: '#order-status'.length })
  })
})

describe('quick fixes', () => {
  const applyFix = (src: string, rule: RuleId) => {
    const f = lintGherkin(src).findings.find((x) => x.ruleId === rule && x.fix)
    expect(f, `no fix for ${rule}`).toBeDefined()
    return f!.fix!.apply(src)
  }
  const pickles = (src: string) => {
    const r = parseGherkin(src)
    if (!r.ok) throw new Error('unparseable: ' + JSON.stringify(r.errors))
    return r.pickles.map((p) => ({ name: p.name, tags: p.tags.map((t) => t.name), steps: p.steps.map((s) => s.text) }))
  }

  it('And → Given', () => {
    const out = applyFix(CASES['starts-with-conjunction'].fires, 'starts-with-conjunction')
    expect(out).toContain('    Given Ana has a saved card')
    expect(ids(out)).not.toContain('starts-with-conjunction')
  })

  it('extracts a Background without changing what runs', () => {
    const src = 'Feature: F\n\n  Scenario: A\n    Given a registered user\n    And a saved card\n    When she pays\n    Then it is confirmed\n\n  Scenario: B\n    Given a registered user\n    And a saved card\n    When she refunds\n    Then it is refunded\n'
    const out = applyFix(src, 'common-givens')
    expect(out).toBe(
      'Feature: F\n\n  Background:\n    Given a registered user\n    And a saved card\n\n  Scenario: A\n    When she pays\n    Then it is confirmed\n\n  Scenario: B\n    When she refunds\n    Then it is refunded\n',
    )
    expect(pickles(out)).toEqual(pickles(src))
    expect(ids(out)).toEqual([])
  })

  it('turns near-duplicates into a Scenario Outline without changing what runs', () => {
    const src = CASES['near-duplicate-scenarios'].fires
    const out = applyFix(src, 'near-duplicate-scenarios')
    expect(out).toContain('Scenario Outline: <scenario>')
    expect(out).toContain('Then she is charged "<value2>"')
    expect(pickles(out)).toEqual(pickles(src))
    expect(ids(out)).not.toContain('near-duplicate-scenarios')
  })

  it('format removes every formatting finding', () => {
    for (const rule of ['format-indentation', 'format-trailing-space', 'format-table', 'format-tags'] as const) {
      const out = applyFix(CASES[rule].fires, rule)
      expect(ids(out).filter((i) => i.startsWith('format-'))).toEqual([])
    }
  })
})

describe('dialect detection', () => {
  it('reads an English feature without a language header in the Spanish interface', () => {
    const r = lintGherkin(CLEAN, defaultConfig, 'es')
    expect(r.parse.ok).toBe(true)
    expect(r.language).toBe('en')
    expect(r.findings).toEqual([])
  })
  it('reads a Spanish feature without a header in the English interface', () => {
    const r = lintGherkin(exampleFeature.es.replace('# language: es\n', ''), defaultConfig, 'en')
    expect(r.parse.ok).toBe(true)
    expect(r.language).toBe('es')
  })
})
