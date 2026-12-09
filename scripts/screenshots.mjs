// Regenerates the README screenshots. Serve the app first (npm run build && npm run preview).
// Usage: BASE_URL=http://localhost:4173 npm run screenshots
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:4173'
const OUT = process.env.OUT ?? 'docs/screenshots'
const browser = await chromium.launch()
await mkdir(OUT, { recursive: true })

async function shot(name, { viewport = { width: 1600, height: 1000 }, colorScheme = 'light', locale = 'es-UY', fullPage = false, before }) {
  const context = await browser.newContext({ viewport, colorScheme, locale, deviceScaleFactor: 1.5 })
  const page = await context.newPage()
  await page.goto(BASE_URL)
  if (before) await before(page)
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage })
  await context.close()
}

// Loads the practice example (a login feature with typical mistakes) and closes the intro.
async function practice(page) {
  const intro = page.getByRole('region', { name: /Cómo se usa|How to use it/ })
  await intro.getByRole('button', { name: /ejemplo con errores|example with mistakes/ }).click()
  await intro.getByRole('button', { name: /Entendido|Got it/ }).click()
}

await shot('findings', { before: practice })
await shot('rules', {
  before: async (page) => {
    await practice(page)
    await page
      .getByRole('region', { name: /Hallazgos|Findings/ })
      .getByRole('button', { name: /^(Por qué|Why):/ })
      .first()
      .click()
  },
})
await shot('assistant-dark', {
  colorScheme: 'dark',
  locale: 'en-US',
  before: async (page) => {
    await page.getByRole('region', { name: 'How to use it' }).getByRole('button', { name: 'Got it' }).click()
    await page.getByRole('button', { name: 'New scenario' }).click()
    const dialog = page.getByRole('dialog', { name: 'New scenario' })
    await dialog.getByLabel('Scenario name').fill('Pay with a new card')
    await dialog.getByLabel('Context (Given)').fill('Ana has a cart worth 800 pesos')
    await dialog.getByLabel('Action (When)').fill('she clicks the Pay button')
    await dialog.getByLabel('Expected outcome (Then)').fill('everything works correctly')
  },
})
await shot('mobile', { viewport: { width: 390, height: 844 }, before: practice })

await browser.close()
console.log(`Screenshots saved in ${OUT}/`)
