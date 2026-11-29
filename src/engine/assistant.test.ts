import { draftToGherkin, insertDraft, isDraftComplete, lintDraft, normaliseTags, type ScenarioDraft } from './assistant'
import { lintGherkin } from './lint'
import { parseGherkin } from './parse'

const draft: ScenarioDraft = {
  name: 'Pagar con la tarjeta guardada',
  tags: 'smoke, @pagos',
  given: 'que Ana tiene una tarjeta guardada\nun carrito de 1.200 pesos',
  when: 'Ana paga el carrito',
  then: 'el pedido queda confirmado\nrecibe el comprobante por correo',
}

describe('scenario assistant', () => {
  it('writes the draft with the dialect keywords, chaining with And', () => {
    expect(draftToGherkin(draft, 'es')).toBe(
      [
        '  @smoke @pagos',
        '  Escenario: Pagar con la tarjeta guardada',
        '    Dado que Ana tiene una tarjeta guardada',
        '    Y un carrito de 1.200 pesos',
        '    Cuando Ana paga el carrito',
        '    Entonces el pedido queda confirmado',
        '    Y recibe el comprobante por correo',
      ].join('\n'),
    )
  })

  it('normalises tags', () => {
    expect(normaliseTags(' smoke,@pay  @@wip ')).toBe('@smoke @pay @wip')
  })

  it('needs a name, an action and at least one outcome', () => {
    expect(isDraftComplete(draft)).toBe(true)
    expect(isDraftComplete({ ...draft, when: ' ' })).toBe(false)
    expect(isDraftComplete({ ...draft, then: '\n' })).toBe(false)
  })

  it('appends to an existing feature, and the result is clean', () => {
    const src = '# language: es\nCaracterística: Pago\n\n  Escenario: Otro\n    Dado que Ana tiene una cuenta\n    Cuando Ana cierra sesión\n    Entonces vuelve al inicio\n'
    const out = insertDraft(src, draft, 'es', 'Pago')
    const r = parseGherkin(out, 'es')
    expect(r.ok && r.pickles.length).toBe(2)
    expect(lintGherkin(out, undefined, 'es').findings).toEqual([])
  })

  it('starts a feature when the document has none', () => {
    const out = insertDraft('', { ...draft, tags: '' }, 'es', 'Pagos')
    expect(out.startsWith('# language: es\nCaracterística: Pagos\n\n  Escenario:')).toBe(true)
    expect(parseGherkin(out).ok).toBe(true)
  })

  it('coaches on the draft while it is being written', () => {
    const ids = lintDraft({ ...draft, when: 'hace clic en el botón Pagar', then: 'todo funciona correctamente' }, 'es').map((f) => f.ruleId)
    expect(ids).toEqual(expect.arrayContaining(['imperative-ui-step', 'vague-outcome']))
    expect(lintDraft(draft, 'es')).toEqual([])
  })
})
