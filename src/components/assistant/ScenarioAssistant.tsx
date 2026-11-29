import { CircleCheck, Plus } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { draftToGherkin, emptyDraft, insertDraft, isDraftComplete, lintDraft, type ScenarioDraft } from '../../engine/assistant'
import { RULES } from '../../engine/rules'
import { useT } from '../../hooks/useT'
import { useStudio } from '../../store/studioStore'
import { Button } from '../ui/Button'
import { Drawer } from '../ui/Drawer'
import { SeverityBadge } from '../ui/SeverityBadge'
import { inputClass } from '../ui/styles'

interface Props {
  open: boolean
  onClose: () => void
  dialect: string
}

type Field = keyof ScenarioDraft

export function ScenarioAssistant({ open, onClose, dialect }: Props) {
  const t = useT()
  const uiLang = useStudio((s) => s.uiLang)
  const config = useStudio((s) => s.config)
  const [draft, setDraft] = useState<ScenarioDraft>(emptyDraft)
  const deferred = useDeferredValue(draft)
  const coaching = useMemo(() => lintDraft(deferred, dialect, config), [deferred, dialect, config])
  const complete = isDraftComplete(draft)
  const touched = Object.values(draft).some((v) => v.trim())

  const field = (key: Field, multiline = false) => {
    const id = `draft-${key}`
    const props = {
      id,
      value: draft[key],
      'aria-describedby': `${id}-hint`,
      onChange: (e: { target: { value: string } }) => setDraft((d) => ({ ...d, [key]: e.target.value })),
      className: `${inputClass} ${multiline ? 'min-h-20 font-mono' : ''}`,
    }
    return (
      <div className="space-y-1">
        <label htmlFor={id} className="text-sm font-medium">
          {t.assistant[key]}
        </label>
        {multiline ? <textarea rows={3} {...props} /> : <input type="text" {...props} />}
        <p id={`${id}-hint`} className="text-xs text-neutral-600 dark:text-neutral-400">
          {t.assistant[`${key}Hint` as const]}
        </p>
      </div>
    )
  }

  const insert = () => {
    const s = useStudio.getState()
    s.setSource(insertDraft(s.source, draft, dialect, t.assistant.featureName))
    setDraft(emptyDraft)
    onClose()
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={t.assistant.title}
      closeLabel={t.close}
      footer={
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" size="sm" onClick={insert} disabled={!complete}>
            <Plus aria-hidden="true" className="size-3.5" />
            {t.assistant.insert}
          </Button>
          {!complete && touched && <p className="text-xs text-neutral-600 dark:text-neutral-400">{t.assistant.incomplete}</p>}
        </div>
      }
    >
      <p className="mb-5 text-sm text-neutral-700 dark:text-neutral-300">{t.assistant.intro}</p>
      <div className="space-y-4">
        {field('name')}
        {field('tags')}
        {field('given', true)}
        {field('when')}
        {field('then', true)}
      </div>

      <section aria-labelledby="draft-coaching" className="mt-6">
        <h3 id="draft-coaching" className="mb-2 text-sm font-semibold">
          {t.assistant.coaching}
        </h3>
        {coaching.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300">
            <CircleCheck aria-hidden="true" className="size-4 shrink-0" />
            {touched ? t.assistant.clean : '—'}
          </p>
        ) : (
          <ul aria-live="polite" className="space-y-2">
            {coaching.map((f, i) => (
              <li key={`${f.ruleId}-${i}`} className="flex flex-wrap items-start gap-2 text-sm">
                <SeverityBadge severity={f.severity} label={t.severity[f.severity]} />
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{RULES[f.ruleId].title[uiLang]}.</span> {RULES[f.ruleId].message[uiLang](f.data)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="draft-preview" className="mt-6">
        <h3 id="draft-preview" className="mb-2 text-sm font-semibold">
          {t.assistant.preview}
        </h3>
        <pre className="rounded-md border border-neutral-200 bg-neutral-50 p-3 font-mono text-xs break-words whitespace-pre-wrap dark:border-neutral-800 dark:bg-neutral-900">
          {draftToGherkin({ ...draft, name: draft.name || '…' }, dialect, 0)}
        </pre>
      </section>
    </Drawer>
  )
}
