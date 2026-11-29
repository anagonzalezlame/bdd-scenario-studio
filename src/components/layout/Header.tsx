import { CircleHelp, FileCheck2, Moon, Sun } from 'lucide-react'
import { useT } from '../../hooks/useT'
import { useStudio } from '../../store/studioStore'
import { IconButton } from '../ui/Button'
import { LangSwitch } from '../ui/LangSwitch'

export function Header() {
  const t = useT()
  const uiLang = useStudio((s) => s.uiLang)
  const theme = useStudio((s) => s.theme)
  const showIntro = useStudio((s) => s.showIntro)
  const { setUiLang, toggleTheme, setShowIntro } = useStudio.getState()

  return (
    <header className="sticky top-0 z-20 border-b border-neutral-200 bg-neutral-50/85 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/85">
      <div className="mx-auto flex h-14 max-w-[100rem] items-center gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900">
            <FileCheck2 aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold">
              <span className="sm:hidden">{t.appShort}</span>
              <span className="hidden sm:inline">{t.appName}</span>
            </p>
            <p className="hidden truncate font-mono text-[0.6875rem] text-neutral-500 sm:block dark:text-neutral-400">{t.tagline}</p>
          </div>
        </div>
        <IconButton label={t.help} aria-pressed={showIntro} onClick={() => setShowIntro(!showIntro)}>
          <CircleHelp className="size-4" />
        </IconButton>
        <LangSwitch value={uiLang} onChange={setUiLang} label={t.uiLang} />
        <IconButton label={theme === 'dark' ? t.themeLight : t.themeDark} onClick={toggleTheme}>
          {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </IconButton>
      </div>
    </header>
  )
}
