import { expect, test } from '@playwright/test'
import { BROKEN_WEB_PORT } from './environment'

test('visitors see a plain error page when content is unavailable', async ({ page }) => {
  const response = await page.goto(`http://jdg.localhost:${BROKEN_WEB_PORT}/uk`)
  expect(response?.status()).toBe(500)
  expect(await response?.text()).not.toMatch(/db-secret|ECONNREFUSED|postgres/i)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Щось пішло не так')
  await expect(page.locator('body')).toHaveCSS('margin', '0px')
})
