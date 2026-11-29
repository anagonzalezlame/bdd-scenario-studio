import type { Lang } from '../engine/types'
import type { Category, Severity } from '../engine/rules'
import type { FixId } from '../engine/lint'

const es = {
  appName: 'Estudio de Escenarios BDD',
  appShort: 'Estudio BDD',
  tagline: 'Gherkin · Cucumber · BRIEF · ISTQB',
  uiLang: 'Idioma de la interfaz',
  themeLight: 'Cambiar a tema claro',
  themeDark: 'Cambiar a tema oscuro',
  close: 'Cerrar',
  editorLabel: 'Editor de Gherkin',
  help: 'Cómo se usa',
  intro: {
    title: 'Cómo se usa',
    steps: [
      'Escribí o pegá tus escenarios Gherkin en el editor. Funciona en español y en inglés.',
      'A la derecha aparecen los hallazgos (errores, avisos y sugerencias), también marcados en el margen del editor.',
      'Tocá «Por qué» para entender cada regla, o el botón de corrección para arreglarlo automáticamente. Cuando no quedan hallazgos, el escenario cumple todas las reglas activas.',
    ],
    practice: 'Probar con un ejemplo con errores',
    restore: 'Volver al ejemplo correcto',
    dismiss: 'Entendido',
  },
  status: {
    ok: (scenarios: number) => (scenarios === 1 ? 'Sintaxis válida · 1 escenario' : `Sintaxis válida · ${scenarios} escenarios`),
    errors: (n: number) => (n === 1 ? '1 error de sintaxis' : `${n} errores de sintaxis`),
    line: (line: number, col: number) => `Línea ${line}, columna ${col}`,
  },
  findings: {
    title: 'Hallazgos',
    summary: (e: number, w: number, i: number) =>
      [e && `${e} ${e === 1 ? 'error' : 'errores'}`, w && `${w} ${w === 1 ? 'aviso' : 'avisos'}`, i && `${i} ${i === 1 ? 'sugerencia' : 'sugerencias'}`]
        .filter(Boolean)
        .join(' · '),
    none: 'Sin hallazgos: el documento cumple todas las reglas activas.',
    line: (n: number) => `Línea ${n}`,
    goTo: (n: number) => `Ir a la línea ${n}`,
    why: 'Por qué',
    whyLabel: (rule: string) => `Por qué: ${rule}`,
    format: 'Formatear documento',
    rules: 'Reglas',
  },
  severity: { error: 'Error', warning: 'Aviso', info: 'Sugerencia' } satisfies Record<Severity, string>,
  fix: {
    format: 'Formatear',
    conjunction: 'Cambiar por «Dado»',
    background: 'Mover a Antecedentes',
    outline: 'Convertir en esquema',
  } satisfies Record<FixId, string>,
  rules: {
    title: 'Reglas',
    intro: 'Cada regla explica por qué existe y de dónde sale. Podés desactivar las que no apliquen a tu equipo.',
    enabled: (rule: string) => `Activar «${rule}»`,
    rationale: 'Por qué importa',
    bad: 'Antes',
    good: 'Después',
    refs: 'Referencias',
    reset: 'Restablecer reglas',
  },
  category: {
    syntax: 'Sintaxis',
    structure: 'Estructura',
    steps: 'Pasos',
    outline: 'Esquemas y ejemplos',
    background: 'Antecedentes',
    language: 'Lenguaje',
    format: 'Formato',
  } satisfies Record<Category, string>,
}

type UI = typeof es

const en: UI = {
  appName: 'BDD Scenario Studio',
  appShort: 'BDD Studio',
  tagline: 'Gherkin · Cucumber · BRIEF · ISTQB',
  uiLang: 'Interface language',
  themeLight: 'Switch to light theme',
  themeDark: 'Switch to dark theme',
  close: 'Close',
  editorLabel: 'Gherkin editor',
  help: 'How to use it',
  intro: {
    title: 'How to use it',
    steps: [
      'Write or paste your Gherkin scenarios in the editor. It works in Spanish and English.',
      'Findings appear on the right (errors, warnings and suggestions), and are also marked in the editor margin.',
      'Select “Why” to understand each rule, or the fix button to repair it automatically. When no findings are left, the scenario follows every active rule.',
    ],
    practice: 'Try an example with mistakes',
    restore: 'Back to the correct example',
    dismiss: 'Got it',
  },
  status: {
    ok: (scenarios) => (scenarios === 1 ? 'Valid syntax · 1 scenario' : `Valid syntax · ${scenarios} scenarios`),
    errors: (n) => (n === 1 ? '1 syntax error' : `${n} syntax errors`),
    line: (line, col) => `Line ${line}, column ${col}`,
  },
  findings: {
    title: 'Findings',
    summary: (e, w, i) =>
      [e && `${e} ${e === 1 ? 'error' : 'errors'}`, w && `${w} ${w === 1 ? 'warning' : 'warnings'}`, i && `${i} ${i === 1 ? 'suggestion' : 'suggestions'}`]
        .filter(Boolean)
        .join(' · '),
    none: 'No findings: the document follows every active rule.',
    line: (n) => `Line ${n}`,
    goTo: (n) => `Go to line ${n}`,
    why: 'Why',
    whyLabel: (rule) => `Why: ${rule}`,
    format: 'Format document',
    rules: 'Rules',
  },
  severity: { error: 'Error', warning: 'Warning', info: 'Suggestion' },
  fix: {
    format: 'Format',
    conjunction: 'Change to “Given”',
    background: 'Move to Background',
    outline: 'Convert to outline',
  },
  rules: {
    title: 'Rules',
    intro: 'Each rule explains why it exists and where it comes from. Switch off the ones that do not fit your team.',
    enabled: (rule) => `Enable “${rule}”`,
    rationale: 'Why it matters',
    bad: 'Before',
    good: 'After',
    refs: 'References',
    reset: 'Reset rules',
  },
  category: {
    syntax: 'Syntax',
    structure: 'Structure',
    steps: 'Steps',
    outline: 'Outlines and examples',
    background: 'Background',
    language: 'Language',
    format: 'Formatting',
  },
}

export const ui: Record<Lang, UI> = { es, en }
