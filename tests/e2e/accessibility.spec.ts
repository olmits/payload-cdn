import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

for (const path of ['/pl', '/uk', '/missing']) {
  test(`${path} has no known accessibility problems`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze()
    expect(violations).toEqual([])
  })
}

test('the language switcher works with the keyboard and shows focus', async ({ page }) => {
  await page.goto('/pl')
  const link = page.getByRole('link', { name: 'Українська' })
  for (let i = 0; i < 5 && !(await link.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab')
  }
  await expect(link).toBeFocused()
  await expect(link).not.toHaveCSS('box-shadow', 'none')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/uk$/)
})
