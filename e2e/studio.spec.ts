import { expect, test } from '@playwright/test'

test('the editor parses the example and reports errors as you type', async ({ page }) => {
  await page.goto('/')
  const editor = page.getByRole('textbox', { name: 'Editor de Gherkin' })
  const status = page.getByRole('status')

  await expect(editor).toContainText('Característica: Pago con tarjeta guardada')
  await expect(status).toHaveText('Sintaxis válida · 1 escenario')

  await editor.click()
  await page.keyboard.press('Control+End')
  await page.keyboard.type('\n  esto no es Gherkin')
  await expect(status).toContainText('1 error de sintaxis · Línea 13')

  await page.keyboard.press('Control+z')
  await expect(status).toHaveText('Sintaxis válida · 1 escenario')
})

test('the editor content survives a reload', async ({ page }) => {
  await page.goto('/')
  const editor = page.getByRole('textbox', { name: 'Editor de Gherkin' })
  await editor.click()
  await page.keyboard.press('Control+End')
  await page.keyboard.type('\n  Escenario: Otro')
  await page.reload()
  await expect(page.getByRole('textbox', { name: 'Editor de Gherkin' })).toContainText('Escenario: Otro')
})
