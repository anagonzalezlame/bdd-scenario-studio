import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { ScenarioAssistant } from './components/assistant/ScenarioAssistant'
import { GherkinEditor, type EditorHandle } from './components/editor/GherkinEditor'
import { FindingsPanel } from './components/findings/FindingsPanel'
import { FileToolbar } from './components/layout/FileToolbar'
import { Header } from './components/layout/Header'
import { IntroCard } from './components/layout/IntroCard'
import { RulesDrawer } from './components/rules/RulesDrawer'
import { detectDialect } from './engine/dialect'
import { formatGherkin } from './engine/format'
import { humanizeParseError } from './engine/humanize'
import { lintGherkin, type Finding, type Fix } from './engine/lint'
import type { RuleId } from './engine/rules'
import { useT } from './hooks/useT'
import { useStudio } from './store/studioStore'

export default function App() {
  const t = useT()
  const theme = useStudio((s) => s.theme)
  const uiLang = useStudio((s) => s.uiLang)
  const source = useStudio((s) => s.source)
  const config = useStudio((s) => s.config)
  const setSource = useStudio((s) => s.setSource)
  const showIntro = useStudio((s) => s.showIntro)
  const editor = useRef<EditorHandle>(null)
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [rules, setRules] = useState<{ open: boolean; focus: RuleId | null }>({ open: false, focus: null })

  // Lint the deferred source so typing never waits for the analysis.
  const deferred = useDeferredValue(source)
  const result = useMemo(() => lintGherkin(deferred, config, uiLang), [deferred, config, uiLang])
  const dialect = detectDialect(source, uiLang)
  const findings = deferred === source ? result.findings : []

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = uiLang
    document.title = t.appName
  }, [uiLang, t.appName])

  const applyFix = useCallback((fix: Fix) => setSource(fix.apply(useStudio.getState().source)), [setSource])
  const fixLabel = useCallback((fix: Fix) => t.fix[fix.id], [t])
  const goTo = useCallback((f: Finding) => editor.current?.focusAt(f.line, f.column), [])

  return (
    <>
      <Header />
      <main className="mx-auto grid max-w-[100rem] gap-5 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_26rem] lg:py-8">
        <h1 className="sr-only">{t.appName}</h1>
        {showIntro && (
          <div className="lg:col-span-2">
            <IntroCard />
          </div>
        )}
        <div className="min-w-0 space-y-2">
          <FileToolbar result={result} onNewScenario={() => setAssistantOpen(true)} />
          <GherkinEditor
            ref={editor}
            value={source}
            onChange={setSource}
            label={t.editorLabel}
            dialect={dialect}
            findings={findings}
            lang={uiLang}
            fixLabel={fixLabel}
            onFix={applyFix}
          />
          <div role="status" className="font-mono text-xs text-neutral-600 dark:text-neutral-400">
            {result.parse.ok ? (
              t.status.ok(result.parse.pickles.length)
            ) : (
              <>
                <span className="font-medium text-red-700 dark:text-red-400">{t.status.errors(result.parse.errors.length)}</span>
                {' · '}
                {t.status.line(result.parse.errors[0].line, result.parse.errors[0].column)}: {humanizeParseError(result.parse.errors[0].message, uiLang, result.parse.errors[0].line)}
              </>
            )}
          </div>
        </div>
        <div className="min-w-0 lg:sticky lg:top-20 lg:self-start">
          <FindingsPanel
            findings={findings}
            lang={uiLang}
            canFormat={result.parse.ok}
            onFormat={() => setSource(formatGherkin(source, result.language).text)}
            onFix={applyFix}
            onGoTo={goTo}
            onExplain={(rule) => setRules({ open: true, focus: rule })}
            onOpenRules={() => setRules({ open: true, focus: null })}
          />
        </div>
      </main>
      <ScenarioAssistant open={assistantOpen} onClose={() => setAssistantOpen(false)} dialect={dialect} />
      <RulesDrawer open={rules.open} focus={rules.focus} onClose={() => setRules((r) => ({ ...r, open: false }))} lang={uiLang} />
    </>
  )
}
