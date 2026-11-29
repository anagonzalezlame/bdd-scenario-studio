import { useEffect, useMemo } from 'react'
import { GherkinEditor } from './components/editor/GherkinEditor'
import { Header } from './components/layout/Header'
import { parseGherkin } from './engine/parse'
import { useT } from './hooks/useT'
import { useStudio } from './store/studioStore'

export default function App() {
  const t = useT()
  const theme = useStudio((s) => s.theme)
  const uiLang = useStudio((s) => s.uiLang)
  const source = useStudio((s) => s.source)
  const setSource = useStudio((s) => s.setSource)
  const result = useMemo(() => parseGherkin(source, uiLang), [source, uiLang])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = uiLang
    document.title = t.appName
  }, [uiLang, t.appName])

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[100rem] space-y-3 px-4 py-6 sm:px-6 lg:py-8">
        <h1 className="sr-only">{t.appName}</h1>
        <GherkinEditor value={source} onChange={setSource} label={t.editorLabel} />
        <div role="status" className="font-mono text-xs text-neutral-600 dark:text-neutral-400">
          {result.ok ? (
            t.status.ok(result.pickles.length)
          ) : (
            <>
              <span className="font-medium text-red-700 dark:text-red-400">{t.status.errors(result.errors.length)}</span>
              {' · '}
              {t.status.line(result.errors[0].line, result.errors[0].column)}: {result.errors[0].message}
            </>
          )}
        </div>
      </main>
    </>
  )
}
