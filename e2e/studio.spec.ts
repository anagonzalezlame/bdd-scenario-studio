import { expect, test, type Page } from '@playwright/test'

const editor = (page: Page) => page.getByRole('textbox', { name: 'Editor de Gherkin' })
const findings = (page: Page) => page.getByRole('region', { name: 'Hallazgos' })

async function replaceSource(page: Page, text: string) {
  await editor(page).click()
  await page.keyboard.press('Control+a')
  await page.keyboard.press('Delete')
  await page.keyboard.insertText(text)
}

test('the example has no findings and reports syntax errors as you type', async ({ page }) => {
  await page.goto('/')
  await expect(editor(page)).toContainText('Característica: Pago con tarjeta guardada')
  await expect(page.getByRole('status')).toHaveText('Sintaxis válida · 1 escenario')
  await expect(findings(page)).toContainText('Sin hallazgos')

  await editor(page).click()
  await page.keyboard.press('Control+End')
  await page.keyboard.type('\n  esto no es Gherkin')
  await expect(page.getByRole('status')).toContainText('1 error de sintaxis · Línea 13')
  await expect(findings(page)).toContainText('Error de sintaxis')

  await page.keyboard.press('Control+z')
  await expect(page.getByRole('status')).toHaveText('Sintaxis válida · 1 escenario')
})

test('findings explain themselves and quick fixes repair the source', async ({ page }) => {
  await page.goto('/')
  await replaceSource(
    page,
    '# language: es\nCaracterística: Pago\n\n  Escenario: Pagar\n    Y que Ana tiene una tarjeta guardada\n    Cuando hace clic en el botón Pagar\n    Entonces el pedido queda confirmado\n',
  )
  const panel = findings(page)
  await expect(panel).toContainText('Empieza con Y / Pero')
  await expect(panel).toContainText('Paso imperativo de interfaz')

  // Explanation opens the rules drawer on that rule.
  await panel.getByRole('button', { name: 'Por qué: Paso imperativo de interfaz' }).click()
  const drawer = page.getByRole('dialog', { name: 'Reglas' })
  await expect(drawer).toContainText('Los pasos declarativos dicen qué hace la persona')
  await expect(drawer.getByRole('link', { name: /Writing better Gherkin/ }).first()).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()

  // Quick fix: And → Given.
  await panel.getByRole('button', { name: 'Cambiar por «Dado»' }).click()
  await expect(editor(page)).toContainText('Dado que Ana tiene una tarjeta guardada')
  await expect(panel).not.toContainText('Empieza con Y / Pero')

  // Go to line moves the cursor into the editor.
  await panel.getByRole('button', { name: 'Ir a la línea 6' }).click()
  await expect(editor(page)).toBeFocused()
})

test('rules can be switched off and formatting fixes layout', async ({ page }) => {
  await page.goto('/')
  await replaceSource(page, 'Feature: F\nScenario: S\n      Given Ana has a card   \n  When she pays\n Then it is confirmed\n')
  const panel = findings(page)
  await expect(panel).toContainText('Sangría')
  await panel.getByRole('button', { name: 'Formatear documento' }).click()
  await expect(panel).toContainText('Sin hallazgos')

  await replaceSource(page, 'Feature: F\n  Scenario: S\n    Given a\n    When b\n')
  await expect(panel).toContainText('Sin resultado esperado')
  await panel.getByRole('button', { name: 'Reglas' }).click()
  await page.getByRole('checkbox', { name: 'Activar «Sin resultado esperado»' }).uncheck()
  await page.keyboard.press('Escape')
  await expect(panel).toContainText('Sin hallazgos')
})

test('the editor content survives a reload', async ({ page }) => {
  await page.goto('/')
  await editor(page).click()
  await page.keyboard.press('Control+End')
  await page.keyboard.type('\n  Escenario: Otro')
  await page.reload()
  await expect(editor(page)).toContainText('Escenario: Otro')
})

test('the intro explains how to use it and loads a practice example', async ({ page }) => {
  await page.goto('/')
  const intro = page.getByRole('region', { name: 'Cómo se usa' })
  await expect(intro).toBeVisible()
  await intro.getByRole('button', { name: 'Probar con un ejemplo con errores' }).click()
  await expect(editor(page)).toContainText('Característica: Inicio de sesión')
  await expect(findings(page)).toContainText('Paso imperativo de interfaz')
  await expect(findings(page)).toContainText('Resultado vago')

  await intro.getByRole('button', { name: 'Entendido' }).click()
  await expect(intro).toBeHidden()
  await page.getByRole('button', { name: 'Cómo se usa' }).click()
  await expect(page.getByRole('region', { name: 'Cómo se usa' })).toBeVisible()
})

test('the assistant coaches while you write and inserts a clean scenario', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Nuevo escenario' }).click()
  const dialog = page.getByRole('dialog', { name: 'Nuevo escenario' })
  const insert = dialog.getByRole('button', { name: 'Insertar en el documento' })
  await expect(insert).toBeDisabled()

  await dialog.getByLabel('Nombre del escenario').fill('Pagar con una tarjeta nueva')
  await dialog.getByLabel('Contexto (Dado)').fill('que Ana tiene un carrito de 800 pesos')
  await dialog.getByLabel('Acción (Cuando)').fill('hace clic en el botón Pagar')
  await dialog.getByLabel('Resultado esperado (Entonces)').fill('todo funciona correctamente')
  await expect(dialog).toContainText('Paso imperativo de interfaz')
  await expect(dialog).toContainText('Resultado vago')

  await dialog.getByLabel('Acción (Cuando)').fill('Ana paga con una tarjeta nueva')
  await dialog.getByLabel('Resultado esperado (Entonces)').fill('el pedido queda confirmado')
  await expect(dialog).toContainText('El borrador cumple las reglas activas.')
  await expect(dialog.locator('pre')).toContainText('Cuando Ana paga con una tarjeta nueva')

  await insert.click()
  await expect(dialog).toBeHidden()
  await expect(editor(page)).toContainText('Escenario: Pagar con una tarjeta nueva')
  await expect(page.getByRole('status')).toHaveText('Sintaxis válida · 2 escenarios')
  await expect(findings(page)).toContainText('Sin hallazgos')
})

test('opens a .feature exported by Test Design Lab', async ({ page }) => {
  await page.goto('/')
  const labExport = [
    '# language: es',
    '# Técnica: Análisis de valores límite',
    'Característica: Descuento por monto',
    '',
    '  Esquema del escenario: Análisis de valores límite',
    '    Dado que monto es <monto>',
    '    Cuando se procesa la entrada',
    '    Entonces el resultado es <resultado esperado>',
    '',
    '    Ejemplos:',
    '      | caso  | monto | resultado esperado |',
    '      | BV-01 | 999   | sin descuento      |',
    '      | BV-02 | 1000  | 10 % de descuento  |',
    '',
  ].join('\n')
  await page.locator('input[type=file]').setInputFiles({ name: 'descuento.feature', mimeType: 'text/plain', buffer: Buffer.from(labExport) })
  await expect(page.getByText('descuento.feature')).toBeVisible()
  await expect(editor(page)).toContainText('Característica: Descuento por monto')
  await expect(page.getByRole('status')).toHaveText('Sintaxis válida · 2 escenarios')
  // The lab's "caso" column identifies the case but is not used in a step.
  await expect(findings(page)).toContainText('Columna sin usar')
})

test('exports the document, a Markdown report, JSON and SARIF', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('region', { name: 'Cómo se usa' }).getByRole('button', { name: 'Probar con un ejemplo con errores' }).click()
  const exports = page.getByRole('group', { name: 'Exportar el documento y el informe' })
  const grab = async (name: string) => {
    const [file] = await Promise.all([page.waitForEvent('download'), exports.getByRole('button', { name }).click()])
    const { readFile } = await import('node:fs/promises')
    return { name: file.suggestedFilename(), text: await readFile((await file.path())!, 'utf8') }
  }

  const feature = await grab('.feature')
  expect(feature.name).toBe('escenarios.feature')
  expect(feature.text).toContain('Característica: Inicio de sesión')

  const md = await grab('Informe (Markdown)')
  expect(md.name).toBe('escenarios-report.md')
  expect(md.text).toContain('# Informe de revisión de Gherkin: escenarios.feature')
  expect(md.text).toContain('### Paso imperativo de interfaz')

  const json = JSON.parse((await grab('Informe (JSON)')).text)
  expect(json.summary.warnings).toBeGreaterThan(0)

  const sarif = await grab('SARIF (GitHub)')
  expect(sarif.name).toBe('escenarios.sarif')
  const parsed = JSON.parse(sarif.text)
  expect(parsed.version).toBe('2.1.0')
  expect(parsed.runs[0].results.length).toBe(json.findings.length)
})
