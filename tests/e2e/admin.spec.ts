import { type ChildProcess, spawn } from 'node:child_process'
import { once } from 'node:events'
import { expect, type Page, test } from '@playwright/test'
import { administrator, cmsEnv, STOPPABLE_CMS_PORT, WEB_PORT } from './environment'
import { sendToWeb } from './request'

// One administrator's visit, step by step, on a site that no other test uses.
test.describe.configure({ mode: 'serial' })

const ADMIN = `http://admin.localhost:${STOPPABLE_CMS_PORT}`
const HOST = 'second.localhost'
const SITE = `http://${HOST}:${WEB_PORT}`

let cms: ChildProcess
let page: Page
const problems: string[] = []

test.beforeAll(async ({ browser }) => {
  cms = spawn(
    process.execPath,
    ['node_modules/next/dist/bin/next', 'start', '-p', String(STOPPABLE_CMS_PORT)],
    { cwd: 'apps/cms', env: { ...process.env, ...cmsEnv, ADMIN_ORIGIN: ADMIN }, stdio: 'ignore' },
  )
  await expect
    .poll(
      () =>
        fetch(`${ADMIN}/admin/login`).then(
          ({ status }) => status,
          () => 0,
        ),
      {
        timeout: 20_000,
      },
    )
    .toBe(200)
  page = await browser.newPage()
  page.on('console', (message) => {
    if (/Content Security Policy/.test(message.text())) problems.push(message.text())
  })
})

test.afterAll(async () => {
  await page?.close()
  cms?.kill()
})

async function choose(field: string, ...options: string[]) {
  for (const option of options) {
    await page.locator(`#field-${field} .rs__control`).click()
    await page.locator('.rs__option').getByText(option, { exact: true }).click()
  }
}

const notice = (text: string | RegExp) =>
  expect(page.locator('.payload-toast-container').getByText(text).first()).toBeVisible()

async function saveSite() {
  await page.getByRole('button', { name: 'Save', exact: true }).click()
}

test('a wrong password is refused, the right one opens the admin area', async () => {
  await page.goto(`${ADMIN}/admin`)
  await expect(page).toHaveURL(/\/admin\/login/)
  const signIn = async (password: string) => {
    await page.getByLabel('Email').fill(administrator.email)
    await page.locator('#field-password').fill(password)
    await page.getByRole('button', { name: 'Login' }).click()
  }
  await signIn('not-the-right-password')
  await notice(/incorrect/)
  await signIn(administrator.password)
  await expect(page).toHaveURL(/\/admin\/?$/)

  const session = (await page.context().cookies()).find(({ name }) => name === 'payload-token')
  expect(session).toMatchObject({ httpOnly: true, sameSite: 'Strict' })
})

test('a site with a taken address is refused, then added with its own', async () => {
  await page.goto(`${ADMIN}/admin/collections/sites/create`)
  await page.locator('#field-name').fill('Second')
  await page.getByRole('button', { name: 'Add Address' }).click()
  await page.locator('#field-addresses__0__host').fill('jdg.localhost')
  await choose('languages', 'English')
  await choose('defaultLanguage', 'English')
  await saveSite()
  await expect(page.getByText('This address already belongs to another site.')).toBeVisible()

  await page.locator('#field-addresses__0__host').fill(HOST)
  await saveSite()
  await expect(page).toHaveURL(/\/sites\/\d+/)
  expect((await sendToWeb(HOST, '/')).status).toBe(404)
})

test('a draft stays hidden until it is published', async () => {
  await page.goto(`${ADMIN}/admin/collections/start-pages/create?locale=en`)
  await choose('site', 'Second')
  await page.locator('#field-title').fill('Second start page')
  await page.locator('#field-description').fill('A short description.')
  await page.locator('.rich-text-lexical [contenteditable=true]').click()
  await page.keyboard.type('Hello from the second site.')
  await page.getByRole('button', { name: 'Save Draft' }).click()
  await expect(page).toHaveURL(/\/start-pages\/\d+/)
  expect((await sendToWeb(HOST, '/en')).status).toBe(404)

  await page
    .getByRole('button', { name: /^Publish/ })
    .first()
    .click()
  await expect(page.locator('.doc-controls').getByText('Published')).toBeVisible()
  const { status, body } = await sendToWeb(HOST, '/en')
  expect(status).toBe(200)
  expect(body).toContain('Hello from the second site.')
})

test('a newer draft does not change what visitors see', async () => {
  await page.locator('#field-title').fill('Unfinished title')
  const saved = page.waitForResponse((response) => response.request().method() === 'PATCH')
  await page.getByRole('button', { name: 'Save Draft' }).click()
  expect((await saved).status()).toBe(200)
  const { body } = await sendToWeb(HOST, '/en')
  expect(body).toContain('Second start page')
  expect(body).not.toContain('Unfinished title')
})

test('search engines are welcome only after the launch', async () => {
  const robots = async () =>
    /<meta name="robots" content="([^"]*)"/.exec((await sendToWeb(HOST, '/en')).body)?.[1]
  expect(await robots()).toBe('noindex')

  await page.goto(`${ADMIN}/admin/collections/sites`)
  await page.getByRole('link', { name: 'Second' }).click()
  await page.locator('#field-launched').check()
  await saveSite()
  await expect.poll(robots).toBeUndefined()
})

test('the audit log lists the visit by user ID only', async () => {
  await page.goto(`${ADMIN}/admin/collections/audit-log?limit=100`)
  const table = page.locator('table')
  for (const action of ['sign-in', 'create', 'publish', 'update']) {
    await expect(table.getByText(action, { exact: true }).first()).toBeVisible()
  }
  await expect(table).not.toContainText('@')
  await expect(page.getByRole('link', { name: 'Create New' })).toHaveCount(0)
})

test('the admin interface breaks none of its security rules', () => {
  expect(problems).toEqual([])
})

test('the site stays up while the CMS is stopped', async ({ page: visitor }) => {
  const exited = once(cms, 'exit')
  cms.kill()
  await exited
  await expect(fetch(`${ADMIN}/admin/login`)).rejects.toThrow()

  await visitor.goto(SITE)
  await expect(visitor).toHaveURL(`${SITE}/en`)
  await expect(visitor.getByRole('heading', { level: 1 })).toHaveText('Second start page')
})
