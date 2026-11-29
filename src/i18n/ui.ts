import type { Lang } from '../engine/types'

const es = {
  appName: 'Estudio de Escenarios BDD',
  appShort: 'Estudio BDD',
  tagline: 'Gherkin · Cucumber · BRIEF · ISTQB',
  uiLang: 'Idioma de la interfaz',
  themeLight: 'Cambiar a tema claro',
  themeDark: 'Cambiar a tema oscuro',
  editorLabel: 'Editor de Gherkin',
  status: {
    ok: (scenarios: number) => (scenarios === 1 ? 'Sintaxis válida · 1 escenario' : `Sintaxis válida · ${scenarios} escenarios`),
    errors: (n: number) => (n === 1 ? '1 error de sintaxis' : `${n} errores de sintaxis`),
    line: (line: number, col: number) => `Línea ${line}, columna ${col}`,
  },
}

type UI = typeof es

const en: UI = {
  appName: 'BDD Scenario Studio',
  appShort: 'BDD Studio',
  tagline: 'Gherkin · Cucumber · BRIEF · ISTQB',
  uiLang: 'Interface language',
  themeLight: 'Switch to light theme',
  themeDark: 'Switch to dark theme',
  editorLabel: 'Gherkin editor',
  status: {
    ok: (scenarios) => (scenarios === 1 ? 'Valid syntax · 1 scenario' : `Valid syntax · ${scenarios} scenarios`),
    errors: (n) => (n === 1 ? '1 syntax error' : `${n} syntax errors`),
    line: (line, col) => `Line ${line}, column ${col}`,
  },
}

export const ui: Record<Lang, UI> = { es, en }
