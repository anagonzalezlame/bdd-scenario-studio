import { HighlightStyle, StreamLanguage, syntaxHighlighting, type StringStream } from '@codemirror/language'
import { tags as t } from '@lezer/highlight'
import { getDialect, stepKeywords } from '../../engine/dialect'

interface State {
  doc: string | null
  title: boolean
}

/** Gherkin highlighting for any dialect the parser knows, built from the official keyword lists. */
export function gherkinLanguage(dialectCode: string) {
  const d = getDialect(dialectCode)
  const titles = [...d.feature, ...d.rule, ...d.background, ...d.scenario, ...d.scenarioOutline, ...d.examples]
    .map((k) => k + ':')
    .sort((a, b) => b.length - a.length)
  const steps = stepKeywords(d)

  const inline = (stream: StringStream, state: State): string | null => {
    if (stream.match(/^<[^<>]+>/)) return 'variableName'
    if (stream.match(/^"[^"]*"/)) return 'string'
    if (stream.match(/^\d+(?:[.,]\d+)*/)) return 'number'
    if (stream.eat('|')) return 'separator'
    stream.next()
    stream.eatWhile(/[^<"|\d]/)
    return state.title ? 'heading' : null
  }

  return StreamLanguage.define<State>({
    name: 'gherkin',
    startState: () => ({ doc: null, title: false }),
    copyState: (s) => ({ ...s }),
    token(stream, state) {
      if (stream.sol()) {
        state.title = false
        if (state.doc) {
          const closing = stream.string.trimStart().startsWith(state.doc)
          stream.skipToEnd()
          if (closing) state.doc = null
          return 'string'
        }
        stream.eatSpace()
        if (stream.eol()) return null
        if (stream.peek() === '#') {
          stream.skipToEnd()
          return 'comment'
        }
        if (stream.peek() === '@') {
          stream.skipToEnd()
          return 'meta'
        }
        const delim = stream.match('"""') ? '"""' : stream.match('```') ? '```' : null
        if (delim) {
          state.doc = delim
          stream.skipToEnd()
          return 'string'
        }
        for (const k of titles) {
          if (stream.match(k)) {
            state.title = true
            return 'heading keyword'
          }
        }
        for (const k of steps) {
          if (stream.match(k)) return 'keyword'
        }
      }
      return inline(stream, state)
    },
    languageData: { commentTokens: { line: '#' } },
  })
}

/** Greyscale highlighting: weight and style only. Colour is reserved for severity. */
export const gherkinHighlight = syntaxHighlighting(
  HighlightStyle.define([
    { tag: t.keyword, class: 'gk-keyword' },
    { tag: t.heading, class: 'gk-title' },
    { tag: t.comment, class: 'gk-comment' },
    { tag: t.meta, class: 'gk-tag' },
    { tag: t.string, class: 'gk-string' },
    { tag: t.number, class: 'gk-number' },
    { tag: t.variableName, class: 'gk-placeholder' },
    { tag: t.separator, class: 'gk-pipe' },
  ]),
)
