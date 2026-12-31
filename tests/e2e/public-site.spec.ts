import { expect, test } from '@playwright/test'
import { WEB_PORT } from './environment'
import { sendToWeb } from './request'

const JDG = `jdg.localhost:${WEB_PORT}`
const ORIGIN = `http://${JDG}`

test('the bare address redirects to the default language', async ({ page }) => {
  const reply = await sendToWeb(JDG, '/')
  expect(reply.status).toBe(307)
  expect(reply.headers.location).toMatch(/\/pl$/)

  await page.goto('/')
  await expect(page).toHaveURL(`${ORIGIN}/pl`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kalkulatory dla JDG')
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl')
})

test('the language switcher shows the page in the other language', async ({ page }) => {
  await page.goto('/pl')
  const switcher = page.getByRole('navigation', { name: 'Wybór języka' })
  await expect(switcher.getByRole('link')).toHaveText(['Polski', 'Українська'])
  await expect(switcher.getByRole('link', { name: 'Polski' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await switcher.getByRole('link', { name: 'Українська' }).click()

  await expect(page).toHaveURL(`${ORIGIN}/uk`)
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Калькулятори для ФОП у Польщі')
  await expect(page.locator('main')).not.toContainText(/[ąćęłńóśźż]/i)
})

test('the page describes itself to search engines', async ({ page }) => {
  await page.goto('/uk')
  await expect(page).toHaveTitle('Калькулятори для ФОП у Польщі | JDG')
  await expect(page.locator('head meta[name=description]')).toHaveAttribute('content', /.+/)
  await expect(page.locator('head link[rel=canonical]')).toHaveAttribute('href', `${ORIGIN}/uk`)
  const alternates = await page
    .locator('head link[rel=alternate][hreflang]')
    .evaluateAll((links) =>
      links.map((link) => [link.getAttribute('hreflang'), link.getAttribute('href')]),
    )
  expect(alternates.sort()).toEqual([
    ['pl', `${ORIGIN}/pl`],
    ['uk', `${ORIGIN}/uk`],
    ['x-default', `${ORIGIN}/pl`],
  ])
})

for (const path of ['/de', '/fr', '/PL', '/pl/missing', '/admin', '/admin/login', '/api/users']) {
  test(`${path} is "not found" in the site's default language`, async ({ page }) => {
    const response = await page.goto(path)
    expect(response?.status()).toBe(404)
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nie znaleziono strony')
  })
}

test('search engines are asked to ignore a site that is not launched', async ({ page }) => {
  for (const path of ['/pl', '/uk']) {
    await page.goto(path)
    await expect(page.locator('head meta[name=robots]')).toHaveAttribute('content', 'noindex')
  }
})

test('an unknown host gets the same answer for every path and learns nothing', async () => {
  const visibleText = (html: string) =>
    html
      .replace(/<script[\s\S]*?<\/script>/g, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  const replies = await Promise.all(
    ['/', '/pl', '/pl/missing', '/admin', '/api/users'].map((path) =>
      sendToWeb('other.example', path),
    ),
  )
  for (const reply of replies) {
    expect(reply.status).toBe(404)
    expect(reply.body).not.toMatch(/jdg|Kalkulatory/i)
  }
  expect(new Set(replies.map((reply) => visibleText(reply.body))).size).toBe(1)
})

test('a forwarded host does not choose the site', async () => {
  const headers = { 'x-forwarded-host': JDG }
  expect((await sendToWeb('other.example', '/pl', { headers })).status).toBe(404)
})

test('links use the registered address, not the Host header', async () => {
  const reply = await sendToWeb('JDG.LOCALHOST:9999', '/pl')
  expect(reply.status).toBe(200)
  expect(reply.body).toContain(`href="${ORIGIN}/pl"`)
  expect(reply.body).not.toContain('9999')
})

test('every script carries a nonce that changes with each request', async () => {
  const nonces = []
  for (const _ of [1, 2]) {
    const { headers, body } = await sendToWeb(JDG, '/pl')
    const nonce = /'nonce-([^']+)'/.exec(String(headers['content-security-policy']))?.[1]
    const scripts = body.match(/<script[^>]*>/g) ?? []
    expect(scripts.length).toBeGreaterThan(0)
    for (const script of scripts) expect(script).toContain(`nonce="${nonce}"`)
    nonces.push(nonce)
  }
  expect(nonces[0]).not.toBe(nonces[1])
})

test('security headers are sent', async () => {
  const { headers } = await sendToWeb(JDG, '/pl')
  const policy = String(headers['content-security-policy'])
  for (const rule of ["object-src 'none'", "base-uri 'none'", "frame-ancestors 'none'"]) {
    expect(policy).toContain(rule)
  }
  expect(policy).not.toContain('unsafe')
  expect(headers['x-content-type-options']).toBe('nosniff')
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
  expect(headers['permissions-policy']).toContain('camera=()')
  expect(headers['x-powered-by']).toBeUndefined()
})

test('the page breaks none of its own security rules', async ({ page }) => {
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  await page.goto('/pl')
  await page.waitForLoadState('networkidle')
  expect(problems).toEqual([])
})
