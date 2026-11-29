import { dialectCodes, parseGherkin } from './parse'

const EN = `Feature: Checkout
  Scenario: Pay with a saved card
    Given a customer with a saved card
    When they pay for the cart
    Then the order is confirmed
`

const ES = `# language: es
Característica: Pago
  Escenario: Pagar con una tarjeta guardada
    Dado un cliente con una tarjeta guardada
    Cuando paga el carrito
    Entonces el pedido queda confirmado
`

describe('parseGherkin', () => {
  it('parses English Gherkin and compiles one pickle per scenario', () => {
    const r = parseGherkin(EN)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.language).toBe('en')
    expect(r.document.feature?.name).toBe('Checkout')
    expect(r.pickles).toHaveLength(1)
    expect(r.pickles[0].steps.map((s) => s.text)).toEqual([
      'a customer with a saved card',
      'they pay for the cart',
      'the order is confirmed',
    ])
  })

  it('honours the "# language" header', () => {
    const r = parseGherkin(ES)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.language).toBe('es')
    expect(r.document.feature?.children[0].scenario?.steps[1].keyword.trim()).toBe('Cuando')
  })

  it('uses the default dialect when there is no header', () => {
    const r = parseGherkin(ES.replace('# language: es\n', ''), 'es')
    expect(r.ok).toBe(true)
  })

  it('collects every syntax error with its line and column', () => {
    const r = parseGherkin(`Feature: Broken
  Scenario: One
    Given something
  this line is not Gherkin
  Scenario Outline: Two
    Given <x>
    Examples:
      | x |
      | 1 | 2 |
`)
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.errors.length).toBeGreaterThanOrEqual(2)
    expect(r.errors[0]).toMatchObject({ line: 4 })
    expect(r.errors[0].message).not.toMatch(/^\(\d+:\d+\)/)
  })

  it('knows the Spanish and English dialects', () => {
    expect(dialectCodes).toContain('es')
    expect(dialectCodes).toContain('en')
  })
})
