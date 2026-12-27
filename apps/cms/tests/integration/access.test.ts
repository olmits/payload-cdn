import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createAdministrator, resetPassword } from '@/administrators'
import { type Cms, startCms } from './cms'

const EMAIL = 'admin@example.com'
const PASSWORD = 'a-long-test-password'
const OWN = ['sites', 'start-pages', 'users', 'audit-log']

let cms: Cms

beforeAll(async () => {
  cms = await startCms()
  await createAdministrator(cms.payload, EMAIL, PASSWORD)
})

afterAll(async () => {
  await cms?.stop()
})

describe('without signing in', () => {
  it.each(OWN)('%s can be neither read nor changed', async (slug) => {
    const requests = [
      cms.api(slug),
      cms.api(`${slug}/1`),
      cms.api(slug, { method: 'POST', body: {} }),
      cms.api(`${slug}/1`, { method: 'PATCH', body: {} }),
      cms.api(`${slug}/1`, { method: 'DELETE' }),
    ]
    for (const response of await Promise.all(requests)) expect(response.status).toBe(403)
  })

  it('no other collection gives anything away', async () => {
    const others = Object.keys(cms.payload.collections).filter((slug) => !OWN.includes(slug))
    expect(others.length).toBeGreaterThan(0)
    for (const slug of others) {
      expect((await cms.api(slug)).status, slug).toBeGreaterThanOrEqual(401)
    }
  })

  it.each(['users/first-register', 'users/forgot-password', 'users/reset-password'])(
    '%s does not exist',
    async (path) => {
      expect((await cms.api(path, { method: 'POST', body: {} })).status).toBe(404)
    },
  )

  it('the API does not exist on another host', async () => {
    expect((await cms.api('sites', { host: 'jdg.localhost' })).status).toBe(404)
  })
})

describe('administrators', () => {
  it('can read every collection after signing in', async () => {
    const cookie = await cms.signIn(EMAIL, PASSWORD)
    for (const slug of OWN) expect((await cms.api(slug, { cookie })).status, slug).toBe(200)
  })

  it('need a password of at least 15 characters', async () => {
    await expect(createAdministrator(cms.payload, 'short@example.com', 'short')).rejects.toThrow()
  })

  it('are locked out after five wrong passwords, and only for a while', async () => {
    const email = 'locked@example.com'
    const { id } = await createAdministrator(cms.payload, email, PASSWORD)
    for (let attempt = 1; attempt <= 5; attempt++) {
      await expect(cms.signIn(email, 'wrong-password')).rejects.toThrow('401')
    }
    await expect(cms.signIn(email, PASSWORD)).rejects.toThrow('401')

    const { lockUntil } = await cms.payload.findByID({
      collection: 'users',
      id,
      showHiddenFields: true,
    })
    const minutes = (new Date(String(lockUntil)).getTime() - Date.now()) / 60_000
    expect(minutes).toBeGreaterThan(9)
    expect(minutes).toBeLessThanOrEqual(10)

    await cms.payload.db.updateOne({
      collection: 'users',
      id,
      data: { lockUntil: new Date(Date.now() - 1000).toISOString() },
    })
    expect(await cms.signIn(email, PASSWORD)).toMatch(/^payload-token=/)
  })

  it('get back in after a password reset, which ends old sessions and the lock', async () => {
    const email = 'reset@example.com'
    const next = 'another-long-password'
    await createAdministrator(cms.payload, email, PASSWORD)
    const oldSession = await cms.signIn(email, PASSWORD)
    for (let attempt = 1; attempt <= 5; attempt++) {
      await expect(cms.signIn(email, 'wrong-password')).rejects.toThrow('401')
    }

    await resetPassword(cms.payload, email, next)

    expect((await cms.api('sites', { cookie: oldSession })).status).toBe(403)
    await expect(cms.signIn(email, PASSWORD)).rejects.toThrow('401')
    expect(await cms.signIn(email, next)).toMatch(/^payload-token=/)
  })

  it('cannot get a password reset for an unknown email', async () => {
    await expect(resetPassword(cms.payload, 'nobody@example.com', PASSWORD)).rejects.toThrow(
      'No administrator',
    )
  })
})
