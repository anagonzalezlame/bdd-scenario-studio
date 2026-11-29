import { ExternalLink } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { RULES, RULE_IDS, defaultConfig, type Category, type RuleId } from '../../engine/rules'
import type { Lang } from '../../engine/types'
import { useT } from '../../hooks/useT'
import { useStudio } from '../../store/studioStore'
import { Button } from '../ui/Button'
import { Drawer } from '../ui/Drawer'
import { SeverityBadge } from '../ui/SeverityBadge'
import { inputClass } from '../ui/styles'

const CATEGORIES: Category[] = ['syntax', 'structure', 'steps', 'outline', 'background', 'language', 'format']

interface Props {
  open: boolean
  focus: RuleId | null
  onClose: () => void
  lang: Lang
}

const codeClass = 'rounded-md border border-neutral-200 bg-neutral-50 p-2.5 font-mono text-xs whitespace-pre-wrap break-words dark:border-neutral-800 dark:bg-neutral-900'

export function RulesDrawer({ open, focus, onClose, lang }: Props) {
  const t = useT()
  const config = useStudio((s) => s.config)
  const { toggleRule, setMaxSteps, resetConfig } = useStudio.getState()
  const list = useRef<HTMLDivElement>(null)

  // Open and scroll to the rule the user asked about.
  useEffect(() => {
    if (!open || !focus) return
    const el = list.current?.querySelector<HTMLDetailsElement>(`[data-rule="${focus}"]`)
    if (el) {
      el.open = true
      el.scrollIntoView({ block: 'start' })
    }
  }, [open, focus])

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={t.rules.title}
      closeLabel={t.close}
      footer={
        <Button size="sm" variant="ghost" onClick={resetConfig} disabled={config.disabled.length === 0 && config.maxSteps === defaultConfig.maxSteps}>
          {t.rules.reset}
        </Button>
      }
    >
      <p className="mb-5 text-sm text-neutral-700 dark:text-neutral-300">{t.rules.intro}</p>
      <div ref={list} className="space-y-6">
        {CATEGORIES.map((cat) => (
          <section key={cat} aria-labelledby={`cat-${cat}`}>
            <h3 id={`cat-${cat}`} className="mb-2 font-mono text-xs font-medium tracking-wide text-neutral-600 uppercase dark:text-neutral-400">
              {t.category[cat]}
            </h3>
            <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
              {RULE_IDS.filter((id) => RULES[id].category === cat).map((id) => {
                const r = RULES[id]
                const enabled = !config.disabled.includes(id)
                const cb = `rule-${id}`
                return (
                  <li key={id} className="px-3 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <input
                        id={cb}
                        type="checkbox"
                        checked={enabled}
                        onChange={() => toggleRule(id)}
                        disabled={id === 'syntax-error'}
                        aria-label={t.rules.enabled(r.title[lang])}
                        className="size-4 shrink-0 accent-neutral-900 dark:accent-neutral-100"
                      />
                      <label htmlFor={cb} className="min-w-0 flex-1 text-sm font-medium">
                        {r.title[lang]}
                      </label>
                      <SeverityBadge severity={r.severity} label={t.severity[r.severity]} />
                    </div>
                    {r.threshold && (
                      <div className="mt-2 flex items-center gap-2 pl-6.5">
                        <label htmlFor={`${cb}-max`} className="text-xs text-neutral-700 dark:text-neutral-300">
                          {r.threshold.label[lang]}
                        </label>
                        <input
                          id={`${cb}-max`}
                          type="number"
                          min={r.threshold.min}
                          max={r.threshold.max}
                          value={config.maxSteps}
                          onChange={(e) => {
                            const n = Number(e.target.value)
                            if (Number.isInteger(n) && n >= r.threshold!.min && n <= r.threshold!.max) setMaxSteps(n)
                          }}
                          className={`${inputClass} w-20 py-1`}
                        />
                      </div>
                    )}
                    <details data-rule={id} className="group mt-1.5 pl-6.5">
                      <summary className="cursor-pointer text-xs text-neutral-600 underline decoration-neutral-300 underline-offset-2 hover:text-neutral-900 dark:text-neutral-400 dark:decoration-neutral-600 dark:hover:text-neutral-100">
                        {t.rules.rationale}
                      </summary>
                      <div className="mt-2 space-y-3 text-sm">
                        <p className="text-neutral-700 dark:text-neutral-300">{r.rationale[lang]}</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <figure>
                            <figcaption className="mb-1 text-xs font-medium">{t.rules.bad}</figcaption>
                            <pre className={codeClass}>{r.bad[lang]}</pre>
                          </figure>
                          <figure>
                            <figcaption className="mb-1 text-xs font-medium">{t.rules.good}</figcaption>
                            <pre className={codeClass}>{r.good[lang]}</pre>
                          </figure>
                        </div>
                        <div>
                          <p className="mb-1 text-xs font-medium">{t.rules.refs}</p>
                          <ul className="space-y-0.5">
                            {r.refs.map((ref) => (
                              <li key={ref.url}>
                                <a href={ref.url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-xs underline underline-offset-2">
                                  {ref.label}
                                  <ExternalLink aria-hidden="true" className="size-3" />
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </details>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </Drawer>
  )
}
