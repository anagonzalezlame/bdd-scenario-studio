import { CircleCheck, SlidersHorizontal, Wand2 } from 'lucide-react'
import type { Finding, Fix } from '../../engine/lint'
import { RULES, type RuleId } from '../../engine/rules'
import type { Lang } from '../../engine/types'
import { useT } from '../../hooks/useT'
import { Button } from '../ui/Button'
import { SeverityBadge } from '../ui/SeverityBadge'

interface Props {
  findings: Finding[]
  lang: Lang
  canFormat: boolean
  onFormat: () => void
  onFix: (fix: Fix) => void
  onGoTo: (f: Finding) => void
  onExplain: (rule: RuleId) => void
  onOpenRules: () => void
}

export function FindingsPanel({ findings, lang, canFormat, onFormat, onFix, onGoTo, onExplain, onOpenRules }: Props) {
  const t = useT()
  const count = (s: Finding['severity']) => findings.filter((f) => f.severity === s).length

  return (
    <section aria-labelledby="findings-h" className="rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
      <header className="space-y-2.5 border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h2 id="findings-h" className="text-sm font-semibold">
            {t.findings.title}
          </h2>
          <p className="font-mono text-xs text-neutral-600 dark:text-neutral-400">
            {findings.length ? t.findings.summary(count('error'), count('warning'), count('info')) : '—'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={onFormat} disabled={!canFormat}>
          <Wand2 aria-hidden="true" className="size-3.5" />
          {t.findings.format}
        </Button>
        <Button size="sm" variant="ghost" onClick={onOpenRules}>
          <SlidersHorizontal aria-hidden="true" className="size-3.5" />
          {t.findings.rules}
        </Button>
        </div>
      </header>

      {findings.length === 0 ? (
        <p className="flex items-center gap-2 px-4 py-6 text-sm text-neutral-700 dark:text-neutral-300">
          <CircleCheck aria-hidden="true" className="size-4 shrink-0" />
          {t.findings.none}
        </p>
      ) : (
        <ul className="max-h-[32rem] divide-y divide-neutral-200 overflow-y-auto dark:divide-neutral-800">
          {findings.map((f, i) => {
            const rule = RULES[f.ruleId]
            return (
              <li key={`${f.ruleId}-${f.line}-${f.column}-${i}`} className="space-y-1.5 px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <SeverityBadge severity={f.severity} label={t.severity[f.severity]} />
                  <span className="text-sm font-medium">{rule.title[lang]}</span>
                  <button
                    type="button"
                    onClick={() => onGoTo(f)}
                    aria-label={t.findings.goTo(f.line)}
                    className="ml-auto font-mono text-xs text-neutral-600 underline decoration-neutral-300 underline-offset-2 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:text-neutral-400 dark:decoration-neutral-600 dark:hover:text-neutral-100 dark:focus-visible:outline-neutral-100"
                  >
                    {t.findings.line(f.line)}
                  </button>
                </div>
                <p className="text-sm text-neutral-700 dark:text-neutral-300">{rule.message[lang](f.data)}</p>
                <div className="flex flex-wrap gap-2 pt-0.5">
                  {f.fix && (
                    <Button size="sm" onClick={() => onFix(f.fix!)}>
                      <Wand2 aria-hidden="true" className="size-3.5" />
                      {t.fix[f.fix.id]}
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => onExplain(f.ruleId)} aria-label={t.findings.whyLabel(rule.title[lang])}>
                    {t.findings.why}
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
