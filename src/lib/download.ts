const TYPES: Record<string, string> = {
  md: 'text/markdown;charset=utf-8',
  json: 'application/json;charset=utf-8',
  sarif: 'application/sarif+json;charset=utf-8',
  feature: 'text/plain;charset=utf-8',
}

export function downloadText(filename: string, text: string) {
  const ext = filename.split('.').pop() ?? ''
  const url = URL.createObjectURL(new Blob([text], { type: TYPES[ext] ?? 'text/plain;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** "login.feature" → "login"; anything else keeps its name. */
export const baseName = (file: string) => file.replace(/\.(feature|txt)$/i, '')
