import { dialects } from '@cucumber/gherkin'
import type { Lang } from './types'

/** Plain-language names for the parser's token types. */
const TOKENS: Record<string, Record<Lang, string>> = {
  EOF: { es: 'el fin del archivo', en: 'the end of the file' },
  Language: { es: 'un encabezado «# language:»', en: 'a “# language:” header' },
  TagLine: { es: 'etiquetas (@…)', en: 'tags (@…)' },
  FeatureLine: { es: 'la línea «Característica:»', en: 'the “Feature:” line' },
  RuleLine: { es: 'una «Regla:»', en: 'a “Rule:”' },
  BackgroundLine: { es: 'unos «Antecedentes:»', en: 'a “Background:”' },
  ScenarioLine: { es: 'un «Escenario:»', en: 'a “Scenario:”' },
  ExamplesLine: { es: 'unos «Ejemplos:»', en: 'an “Examples:”' },
  StepLine: { es: 'un paso (Dado, Cuando, Entonces…)', en: 'a step (Given, When, Then…)' },
  DocStringSeparator: { es: 'un bloque de texto («"""»)', en: 'a doc string (“"""”)' },
  TableRow: { es: 'una fila de tabla (| … |)', en: 'a table row (| … |)' },
  Comment: { es: 'un comentario (#)', en: 'a comment (#)' },
  Empty: { es: 'una línea vacía', en: 'an empty line' },
  Other: { es: 'texto de descripción', en: 'description text' },
}

const list = (items: string[], lang: Lang) =>
  items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} ${lang === 'es' ? 'o' : 'or'} ${items[items.length - 1]}`

/** Language whose Feature keyword starts the line, if it is not the one being parsed. */
function otherFeatureLanguage(got: string): string | undefined {
  const t = got.trim()
  for (const [code, d] of Object.entries(dialects)) {
    if (d.feature.some((k) => t.startsWith(k + ':'))) return code
  }
  return undefined
}

/**
 * Rewrites a raw parser message ("expected: #EOF, #Comment, got 'x'") in plain language, with a hint
 * for the most common causes. Unknown messages are returned unchanged.
 */
export function humanizeParseError(raw: string, lang: Lang, line: number): string {
  const es = lang === 'es'

  if (/inconsistent cell count/i.test(raw)) {
    return es
      ? 'Las filas de esta tabla tienen distinta cantidad de celdas. Revisá que cada fila tenga los mismos «|».'
      : 'The rows of this table have different numbers of cells. Check that every row has the same “|” separators.'
  }

  const lang404 = raw.match(/Language not supported: (.+)/)
  if (lang404) {
    return es ? `El idioma «${lang404[1]}» no existe en Gherkin. Probá con «es» o «en».` : `Gherkin has no language “${lang404[1]}”. Try “en” or “es”.`
  }

  const eof = raw.match(/unexpected end of file, expected: (.+)/i)
  if (eof) {
    const unclosedDoc = /#DocStringSeparator/.test(eof[1]) && /#Other/.test(eof[1])
    if (unclosedDoc) return es ? 'El archivo terminó sin cerrar un bloque de texto: falta el «"""» final.' : 'The file ended inside a doc string: the closing “"""” is missing.'
    const names = eof[1].split(/,\s*/).map((t) => TOKENS[t.replace('#', '')]?.[lang]).filter((x): x is string => !!x)
    return es ? `El archivo terminó antes de tiempo. Se esperaba ${list(names, lang)}.` : `The file ended too early. Expected ${list(names, lang)}.`
  }

  const m = raw.match(/expected: (.+), got '(.*)'$/s)
  if (!m) return raw
  const expected = m[1].split(/,\s*/).map((t) => t.replace('#', ''))
  const got = m[2]
  const names = expected.map((t) => TOKENS[t]?.[lang]).filter((x): x is string => !!x)

  // Hints for the usual suspects.
  if (expected.includes('FeatureLine') && !expected.includes('StepLine')) {
    const other = otherFeatureLanguage(got)
    if (other) {
      return es
        ? `«${got.trim()}» está en otro idioma de Gherkin. Agregá «# language: ${other}» en la primera línea.`
        : `“${got.trim()}” is in another Gherkin language. Add “# language: ${other}” as the first line.`
    }
    if (line <= 2) {
      return es
        ? `Un archivo .feature empieza con «Característica:» (o «Feature:»). Se encontró «${got.trim()}».`
        : `A .feature file starts with “Feature:”. Found “${got.trim()}”.`
    }
  }
  if (expected.includes('StepLine')) {
    return es
      ? `«${got.trim()}» no es un paso ni una sección válida. Los pasos empiezan con Dado, Cuando, Entonces, Y o Pero.`
      : `“${got.trim()}” is not a step or a valid section. Steps start with Given, When, Then, And or But.`
  }
  return es ? `No se esperaba «${got.trim()}» acá. Puede ir ${list(names, lang)}.` : `“${got.trim()}” is not expected here. This can be ${list(names, lang)}.`
}
