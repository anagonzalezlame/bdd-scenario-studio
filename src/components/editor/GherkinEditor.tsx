import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { EditorState } from '@codemirror/state'
import { EditorView, drawSelection, highlightActiveLine, keymap, lineNumbers } from '@codemirror/view'
import { useEffect, useRef } from 'react'

interface Props {
  value: string
  onChange: (value: string) => void
  label: string
}

/** CodeMirror 6 editor. Gherkin highlighting and the lint gutter are added in phase 3. */
export function GherkinEditor({ value, onChange, label }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    const v = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(),
          history(),
          drawSelection(),
          highlightActiveLine(),
          EditorState.tabSize.of(2),
          // Tab indents inside the editor; Escape then Tab leaves it, so keyboard users are never trapped.
          keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
          EditorView.contentAttributes.of({ 'aria-label': label, spellcheck: 'false' }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) onChangeRef.current(u.state.doc.toString())
          }),
        ],
      }),
    })
    view.current = v
    return () => v.destroy()
    // The editor is created once; later prop changes are synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep the accessible name in sync with the interface language.
  useEffect(() => {
    view.current?.contentDOM.setAttribute('aria-label', label)
  }, [label])

  // Replace the document when it changes from outside (e.g. loading an example).
  useEffect(() => {
    const v = view.current
    if (v && v.state.doc.toString() !== value) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } })
    }
  }, [value])

  return (
    <div
      ref={host}
      className="overflow-hidden rounded-lg border border-neutral-300 bg-white font-mono text-sm dark:border-neutral-700 dark:bg-neutral-900 [&_.cm-editor]:min-h-80 [&_.cm-editor.cm-focused]:outline-2 [&_.cm-editor.cm-focused]:outline-neutral-900 dark:[&_.cm-editor.cm-focused]:outline-neutral-100"
    />
  )
}
