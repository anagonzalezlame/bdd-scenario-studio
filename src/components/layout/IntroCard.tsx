import { FlaskConical, RotateCcw } from 'lucide-react'
import { exampleFeature, practiceFeature } from '../../data/examples'
import { useT } from '../../hooks/useT'
import { useStudio } from '../../store/studioStore'
import { Button } from '../ui/Button'

/** First-visit guide: three steps and a practice example that shows the rules at work. */
export function IntroCard() {
  const t = useT()
  const uiLang = useStudio((s) => s.uiLang)
  const { setSource, setShowIntro } = useStudio.getState()

  return (
    <section aria-labelledby="intro-h" className="rounded-lg border border-neutral-200 bg-white px-4 py-4 sm:px-5 dark:border-neutral-800 dark:bg-neutral-900">
      <h2 id="intro-h" className="text-sm font-semibold">
        {t.intro.title}
      </h2>
      <ol className="mt-2.5 grid gap-2.5 text-sm text-neutral-700 md:grid-cols-3 dark:text-neutral-300">
        {t.intro.steps.map((step, i) => (
          <li key={i} className="flex gap-2.5">
            <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center rounded-full bg-neutral-900 font-mono text-[0.6875rem] font-medium text-white dark:bg-neutral-100 dark:text-neutral-900">
              {i + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="primary" onClick={() => setSource(practiceFeature[uiLang])}>
          <FlaskConical aria-hidden="true" className="size-3.5" />
          {t.intro.practice}
        </Button>
        <Button size="sm" onClick={() => setSource(exampleFeature[uiLang])}>
          <RotateCcw aria-hidden="true" className="size-3.5" />
          {t.intro.restore}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setShowIntro(false)}>
          {t.intro.dismiss}
        </Button>
      </div>
    </section>
  )
}
