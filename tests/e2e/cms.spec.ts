import { expect, test } from '@playwright/test'
import { CMS_PORT } from './environment'
import { sendToCms, sendToWeb } from './request'

const ADMIN = `admin.localhost:${CMS_PORT}`

test('the bare address leads to the admin area', async () => {
  const reply = await sendToCms(ADMIN, '/')
  expect(reply.status).toBe(307)
  expect(reply.headers.location).toBe(`http://${ADMIN}/admin`)
})

test('the sign-in area opens with security headers', async () => {
  const { status, headers } = await sendToCms(ADMIN, '/admin/login')
  expect(status).toBe(200)
  expect(headers['x-robots-tag']).toBe('noindex')
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(headers['x-powered-by']).toBeUndefined()
})

for (const [host, path] of [
  ['jdg.localhost', '/admin'],
  ['jdg.localhost', '/api/sites'],
  ['other.example', '/admin'],
  [ADMIN, '/pl'],
] as const) {
  test(`the CMS answers "not found" for ${host}${path}`, async () => {
    expect((await sendToCms(host, path)).status).toBe(404)
  })
}

for (const path of [
  '/api/users/first-register',
  '/api/users/forgot-password',
  '/api/users/reset-password',
  '/api/users/forgot%2Dpassword',
  '/api/Users/First-Register',
]) {
  test(`${path} is closed`, async () => {
    expect((await sendToCms(ADMIN, path, { method: 'POST' })).status).toBe(404)
  })
}

for (const path of ['/api/sites', '/api/start-pages', '/api/users', '/api/audit-log']) {
  test(`${path} refuses visitors who are not signed in`, async () => {
    expect((await sendToCms(ADMIN, path)).status).toBe(403)
  })
}

test('the public application has no admin area, even for the admin address', async () => {
  for (const path of ['/admin', '/admin/login', '/api/users', '/api/users/login']) {
    expect((await sendToWeb('admin.localhost', path)).status).toBe(404)
  }
})
