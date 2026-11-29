import { CircleAlert, Info, TriangleAlert } from 'lucide-react'
import type { Severity } from '../../engine/rules'
import { cn } from '../../lib/cn'

const styles: Record<Severity, string> = {
  error: 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200',
  warning: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200',
  info: 'border-neutral-200 bg-neutral-100 text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300',
}

const icons = { error: CircleAlert, warning: TriangleAlert, info: Info }

/** Severity shown with colour, an icon and a word, so it never depends on colour alone. */
export function SeverityBadge({ severity, label }: { severity: Severity; label: string }) {
  const Icon = icons[severity]
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-[0.6875rem] font-medium', styles[severity])}>
      <Icon aria-hidden="true" className="size-3" />
      {label}
    </span>
  )
}
