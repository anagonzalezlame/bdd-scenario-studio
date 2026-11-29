import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { lintGutter, setDiagnostics, type Diagnostic } from '@codemirror/lint'
import { Compartment, EditorSelection, EditorState } from '@codemirror/state'
import { EditorView, drawSelection, highlightActiveLine, keymap, lineNumbers } from '@codemirror/view'
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import type { Finding, Fix } from '../../engine/lint'
import { RULES } from '../../engine/rules'
import type { Lang } from '../../engine/types'
import { gherkinHighlight, gherkinLanguage } from './gherkinLanguage'
import { findingRange } from './range'

export interface EditorHandle {
  /** Moves the cursor to a 1-based line and column, scrolls it into view and focuses the editor. */
  focusAt: (line: number, column: number) => void
}

interface Props {
  value: string
  onChange: (value: string) => void
  label: string
  dialect: string
  findings: Finding[]
  lang: Lang
  fixLabel: (fix: Fix) => string
  onFix: (fix: Fix) => void
  ref?: Ref<EditorHandle>
}

export function GherkinEditor({ value, onChange, label, dialect, findings, lang, fixLabel, onFix, ref }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const language = useRef(new Compartment())
  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useImperativeHandle(ref, () => ({
    focusAt: (line, column) => {
      const v = view.current
      if (!v) return
      const l = v.state.doc.line(Math.min(Math.max(line, 1), v.state.doc.lines))
      const pos = Math.min(l.from + Math.max(column - 1, 0), l.to)
      v.dispatch({ selection: EditorSelection.cursor(pos), effects: EditorView.scrollIntoView(pos, { y: 'center' }) })
      v.focus()
    },
  }))

  useEffect(() => {
    const v = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(),
          lintGutter(),
          history(),
          drawSelection(),
          highlightActiveLine(),
          language.current.of(gherkinLanguage(dialect)),
          gherkinHighlight,
          EditorState.tabSize.of(2),
          // Tab indents inside the editor; Escape then Tab leaves it, so keyboard users are never trapped.
          keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
          EditorView.contentAttributes.of({ 'aria-label': label, spellcheck: 'false', tabindex: '0' }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) onChangeRef.current(u.state.doc.toString())
          }),
        ],
      }),
    })
    view.current = v
    return () => v.destroy()
    // The editor is created once; later prop changes are synced by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    view.current?.contentDOM.setAttribute('aria-label', label)
  }, [label])

  useEffect(() => {
    view.current?.dispatch({ effects: language.current.reconfigure(gherkinLanguage(dialect)) })
  }, [dialect])

  // Replace the document when it changes from outside (loading an example, applying a fix).
  useEffect(() => {
    const v = view.current
    if (v && v.state.doc.toString() !== value) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } })
    }
  }, [value])

  // Findings come from the same source the editor shows; publish them as diagnostics.
  useEffect(() => {
    const v = view.current
    if (!v || v.state.doc.toString() !== value) return
    const diagnostics: Diagnostic[] = findings.map((f) => ({
      ...findingRange(v.state.doc, f),
      severity: f.severity,
      source: RULES[f.ruleId].title[lang],
      message: RULES[f.ruleId].message[lang](f.data),
      actions: f.fix ? [{ name: fixLabel(f.fix), apply: () => onFix(f.fix!) }] : [],
    }))
    v.dispatch(setDiagnostics(v.state, diagnostics))
  }, [findings, value, lang, fixLabel, onFix])

  return (
    <div
      ref={host}
      className="overflow-hidden rounded-lg border border-neutral-300 bg-white font-mono text-sm dark:border-neutral-700 dark:bg-neutral-900 [&_.cm-editor]:min-h-[28rem] [&_.cm-editor.cm-focused]:outline-2 [&_.cm-editor.cm-focused]:outline-neutral-900 dark:[&_.cm-editor.cm-focused]:outline-neutral-100 [&_.cm-gutters]:border-neutral-200 [&_.cm-gutters]:bg-neutral-50 dark:[&_.cm-gutters]:border-neutral-800 dark:[&_.cm-gutters]:bg-neutral-950 dark:[&_.cm-activeLine]:bg-neutral-800/40 dark:[&_.cm-activeLineGutter]:bg-neutral-800/40 dark:[&_.cm-cursor]:border-neutral-100"
    />
  )
}
