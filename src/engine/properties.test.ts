import fc from 'fast-check'
import { formatGherkin } from './format'
import { lintGherkin } from './lint'
import { parseGherkin } from './parse'

/* Random but valid Gherkin, written with messy layout: random indentation, trailing spaces,
   unaligned tables and spaced-out tags. The properties must hold for every one of them. */

const word = fc.constantFrom('cart', 'card', 'Ana', 'order', 'coupon', 'pays', 'refund', 'saved', '100', '"5"', 'total', 'is', 'a', 'the')
const text = fc.array(word, { minLength: 1, maxLength: 5 }).map((w) => w.join(' '))
const sp = fc.integer({ min: 0, max: 6 }).map((n) => ' '.repeat(n))
const trail = fc.constantFrom('', ' ', '  ')
const cell = fc.oneof(fc.constantFrom('a', '1', 'x y', 'a\\|b', ''), word)

const table = fc
  .tuple(fc.integer({ min: 1, max: 3 }), fc.integer({ min: 1, max: 3 }))
  .chain(([cols, rows]) => fc.array(fc.array(cell, { minLength: cols, maxLength: cols }), { minLength: rows, maxLength: rows }))
  .chain((rows) => fc.array(fc.tuple(sp, fc.constantFrom(' ', '', '   ')), { minLength: rows.length, maxLength: rows.length }).map((pads) =>
    rows.map((r, i) => pads[i][0] + '|' + r.map((c) => pads[i][1] + c + pads[i][1]).join('|') + '|'),
  ))

const docString = fc
  .tuple(sp, fc.array(fc.tuple(fc.integer({ min: 0, max: 8 }), text, trail), { maxLength: 3 }))
  .map(([pad, body]) => [pad + '"""', ...body.map(([n, t, tr]) => ' '.repeat(n) + t + tr), pad + '"""'])

const step = fc
  .tuple(sp, fc.constantFrom('Given ', 'When ', 'Then ', 'And ', 'But ', '* '), text, trail, fc.option(fc.oneof(table, docString), { nil: undefined }))
  .map(([pad, kw, t, tr, arg]) => [pad + kw + t + tr, ...(arg ?? [])])

const tags = fc.array(fc.constantFrom('@smoke', '@pay', '@wip'), { maxLength: 2 }).chain((t) =>
  fc.constantFrom(' ', '   ').map((gap) => (t.length ? [t.join(gap)] : [])),
)

const scenario = fc
  .tuple(tags, sp, text, fc.array(step, { minLength: 1, maxLength: 4 }))
  .map(([tg, pad, name, steps]) => [...tg, pad + 'Scenario: ' + name, ...steps.flat(), ''])

const background = fc.array(step, { minLength: 1, maxLength: 2 }).map((steps) => ['Background:', ...steps.flat(), ''])

const feature = fc
  .tuple(fc.option(background, { nil: undefined }), fc.array(scenario, { minLength: 1, maxLength: 3 }), fc.boolean())
  .map(([bg, scenarios, rule]) => ['Feature: Generated', '', ...(rule ? ['Rule: R', ''] : []), ...(bg ?? []), ...scenarios.flat()].join('\n'))

const runnable = (src: string) => {
  const r = parseGherkin(src)
  if (!r.ok) throw new Error('generated invalid Gherkin:\n' + src + '\n' + JSON.stringify(r.errors))
  return r.pickles.map((p) => ({
    name: p.name,
    tags: p.tags.map((t) => t.name),
    steps: p.steps.map((s) => ({ text: s.text, type: s.type, arg: s.argument })),
  }))
}

const RUNS = { numRuns: 400 }

describe('properties', () => {
  it('formatting is idempotent', () => {
    fc.assert(fc.property(feature, (src) => {
      const once = formatGherkin(src).text
      expect(formatGherkin(once).text).toBe(once)
    }), RUNS)
  })

  it('formatting never changes what Cucumber runs', () => {
    fc.assert(fc.property(feature, (src) => {
      expect(runnable(formatGherkin(src).text)).toEqual(runnable(src))
    }), RUNS)
  })

  it('formatted output has no formatting findings', () => {
    fc.assert(fc.property(feature, (src) => {
      const out = formatGherkin(src).text
      expect(lintGherkin(out).findings.filter((f) => f.ruleId.startsWith('format-'))).toEqual([])
    }), RUNS)
  })

  it('every quick fix yields valid Gherkin and removes its finding', () => {
    fc.assert(fc.property(feature, (src) => {
      const before = lintGherkin(src).findings
      for (const f of before.filter((x) => x.fix)) {
        const out = f.fix!.apply(src)
        expect(parseGherkin(out).ok).toBe(true)
        const count = (s: string) => lintGherkin(s).findings.filter((x) => x.ruleId === f.ruleId).length
        expect(count(out)).toBeLessThan(count(src))
      }
    }), { numRuns: 200 })
  })
})
