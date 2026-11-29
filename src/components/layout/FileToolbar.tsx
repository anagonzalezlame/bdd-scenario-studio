import { Download, FileUp, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { toJsonReport, toMarkdownReport, toSarif } from '../../engine/export'
import type { LintResult } from '../../engine/lint'
import { useT } from '../../hooks/useT'
import { baseName, downloadText } from '../../lib/download'
import { useStudio } from '../../store/studioStore'
import { Button } from '../ui/Button'

interface Props {
  result: LintResult
  onNewScenario: () => void
}

export function FileToolbar({ result, onNewScenario }: Props) {
  const t = useT()
  const uiLang = useStudio((s) => s.uiLang)
  const source = useStudio((s) => s.source)
  const fileName = useStudio((s) => s.fileName) ?? t.file.defaultName
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const base = baseName(fileName)

  const open = async (file: File | undefined) => {
    if (!file) return
    try {
      useStudio.getState().openFile(file.name, await file.text())
      setError(null)
    } catch {
      setError(t.file.readError(file.name))
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto min-w-0 truncate font-mono text-xs text-neutral-600 dark:text-neutral-400" title={fileName}>
          <span className="sr-only">{t.file.toolbar}: </span>
          {fileName}
        </p>
        <input
          ref={input}
          type="file"
          accept=".feature,.txt,text/plain"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            void open(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <Button size="sm" onClick={() => input.current?.click()} title={t.file.openHint}>
          <FileUp aria-hidden="true" className="size-3.5" />
          {t.file.open}
        </Button>
        <Button size="sm" variant="primary" onClick={onNewScenario}>
          <Plus aria-hidden="true" className="size-3.5" />
          {t.file.newScenario}
        </Button>
      </div>
      <div role="group" aria-label={t.file.exportGroup} className="flex flex-wrap items-center gap-1.5">
        <span aria-hidden="true" className="mr-1 inline-flex items-center gap-1 text-xs text-neutral-600 dark:text-neutral-400">
          <Download className="size-3.5" />
          {t.file.export}:
        </span>
        <Button size="sm" variant="ghost" onClick={() => downloadText(`${base}.feature`, source)}>
          {t.file.feature}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => downloadText(`${base}-report.md`, toMarkdownReport(result, fileName, uiLang))}>
          {t.file.markdown}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => downloadText(`${base}-report.json`, toJsonReport(result, fileName, uiLang))}>
          {t.file.json}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => downloadText(`${base}.sarif`, toSarif(result, fileName, uiLang))}>
          {t.file.sarif}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  )
}
