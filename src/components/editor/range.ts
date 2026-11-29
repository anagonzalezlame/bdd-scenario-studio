import type { Text } from '@codemirror/state'
import type { Finding } from '../../engine/lint'

/** Converts a finding's 1-based line/column to document offsets, clamped to its line. */
export function findingRange(doc: Text, f: Finding) {
  const line = doc.line(Math.min(Math.max(f.line, 1), doc.lines))
  const from = Math.min(line.from + Math.max(f.column - 1, 0), line.to)
  const to = f.length > 0 ? Math.min(from + f.length, line.to) : line.to
  return { from, to: Math.max(to, from) }
}
