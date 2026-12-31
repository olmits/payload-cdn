import { afterAll, beforeAll, expect, it } from 'vitest'
import { createAdministrator } from '@/administrators'
import { type Cms, startCms } from './cms'

const EMAIL = 'admin@example.com'
const PASSWORD = 'a-long-test-password'

let cms: Cms
let adminId: string
let cookie: string

beforeAll(async () => {
  cms = await startCms()
  adminId = String((await createAdministrator(cms.payload, EMAIL, PASSWORD)).id)
  cookie = await cms.signIn(EMAIL, PASSWORD)
})

afterAll(async () => {
  await cms?.stop()
})

const read = async () =>
  (await cms.payload.find({ collection: 'audit-log', sort: 'id', pagination: false })).docs

/** Runs an action and returns only the records it added. */
async function recordsOf(action: () => Promise<unknown>) {
  const before = (await read()).length
  await action()
  return (await read())
    .slice(before)
    .map(({ actorId, action: name, collection, documentId }) => [
      actorId,
      name,
      collection,
      documentId,
    ])
}

async function send(method: string, path: string, body?: unknown) {
  const response = await cms.api(path, { method, body, cookie })
  const result = await response.json()
  expect(response.ok, JSON.stringify(result)).toBe(true)
  return String((result.doc ?? result).id)
}

const site = (host: string) => ({
  name: 'Secret name',
  addresses: [{ host }],
  languages: ['pl'],
  defaultLanguage: 'pl',
  launched: false,
})

const body = {
  root: {
    type: 'root',
    version: 1,
    direction: null,
    format: '',
    indent: 0,
    children: [
      {
        type: 'paragraph',
        version: 1,
        direction: null,
        format: '',
        indent: 0,
        children: [
          {
            type: 'text',
            version: 1,
            text: 'Text',
            format: 0,
            detail: 0,
            mode: 'normal',
            style: '',
          },
        ],
      },
    ],
  },
}

it('records the account created from the command line, and the sign-in', async () => {
  const records = await read()
  expect(records.map(({ actorId, action, documentId }) => [actorId, action, documentId])).toEqual([
    ['system', 'create', adminId],
    [adminId, 'sign-in', adminId],
  ])
})

it('records one entry for each change to a site', async () => {
  let id = ''
  expect(
    await recordsOf(async () => {
      id = await send('POST', 'sites', site('one.localhost'))
    }),
  ).toEqual([[adminId, 'create', 'sites', id]])
  expect(await recordsOf(() => send('PATCH', `sites/${id}`, { launched: true }))).toEqual([
    [adminId, 'update', 'sites', id],
  ])
})

it('tells drafts, publishing and unpublishing apart', async () => {
  const siteId = Number(await send('POST', 'sites', site('two.localhost')))
  const page = { site: siteId, title: 'Title', description: 'Description', body }
  let id = ''
  const steps: [string, () => Promise<unknown>][] = [
    [
      'create',
      async () => {
        id = await send('POST', 'start-pages?draft=true', { ...page, _status: 'draft' })
      },
    ],
    [
      'update',
      () => send('PATCH', `start-pages/${id}?draft=true`, { title: 'B', _status: 'draft' }),
    ],
    ['publish', () => send('PATCH', `start-pages/${id}`, { _status: 'published' })],
    [
      'update',
      () => send('PATCH', `start-pages/${id}?draft=true`, { title: 'C', _status: 'draft' }),
    ],
    ['publish', () => send('PATCH', `start-pages/${id}`, { _status: 'published' })],
    ['unpublish', () => send('PATCH', `start-pages/${id}`, { _status: 'draft' })],
    ['delete', () => send('DELETE', `start-pages/${id}`)],
  ]
  for (const [action, step] of steps) {
    expect(await recordsOf(step)).toEqual([[adminId, action, 'start-pages', id]])
  }
})

it('records changes to accounts and signing out', async () => {
  const other = { email: 'other@example.com', password: PASSWORD }
  const id = await send('POST', 'users', other)
  const session = await cms.signIn(other.email, other.password)
  expect(
    await recordsOf(() => cms.api('users/logout', { method: 'POST', cookie: session, body: {} })),
  ).toEqual([[id, 'sign-out', 'users', id]])
  expect(await recordsOf(() => send('DELETE', `users/${id}`))).toEqual([
    [adminId, 'delete', 'users', id],
  ])
})

it('records nothing when a change is refused', async () => {
  const records = await recordsOf(async () => {
    const response = await cms.api('sites', { method: 'POST', body: site('one.localhost'), cookie })
    expect(response.status).toBe(400)
  })
  expect(records).toEqual([])
})

it('holds no email address, password or content', async () => {
  const text = JSON.stringify(await read())
  expect(text).not.toMatch(/@|password|Secret name|localhost|Title/)
  const fields = Object.keys((await read())[0] ?? {}).sort()
  expect(fields).toEqual([
    'action',
    'actorId',
    'collection',
    'createdAt',
    'documentId',
    'id',
    'updatedAt',
  ])
})

it('cannot be added to, changed or cleared by an administrator', async () => {
  const [first] = await read()
  const record = { actorId: 'x', action: 'delete', collection: 'sites', documentId: '1' }
  const before = await read()
  for (const [method, path, data] of [
    ['POST', 'audit-log', record],
    ['PATCH', `audit-log/${first?.id}`, record],
    ['PATCH', 'audit-log?where[id][exists]=true', record],
    ['DELETE', `audit-log/${first?.id}`, undefined],
    ['DELETE', 'audit-log?where[id][exists]=true', undefined],
  ] as const) {
    expect((await cms.api(path, { method, body: data, cookie })).status, path).toBe(403)
  }
  expect(await read()).toEqual(before)
})
