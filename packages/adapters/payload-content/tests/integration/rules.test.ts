import type { Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { pageText } from './content'
import { ADMIN_HOST, startTestPayload } from './database'

let payload: Payload
let stop: () => Promise<void>
let count = 0

beforeAll(async () => {
  const started = await startTestPayload()
  payload = started.payload
  stop = started.stop
})

afterAll(async () => {
  await stop?.()
})

const newAddress = () => `site-${++count}.localhost`

const createSite = (hosts: string[] = [newAddress()]) =>
  payload.create({
    collection: 'sites',
    data: {
      name: 'Site',
      addresses: hosts.map((host) => ({ host })),
      languages: ['pl', 'uk'],
      defaultLanguage: 'pl',
      launched: false,
    },
  })

const createPage = (site: number | string, status: 'draft' | 'published', locale = 'pl') =>
  payload.create({
    collection: 'start-pages',
    locale: locale as 'pl',
    draft: status === 'draft',
    data: { site, ...pageText('Page'), _status: status },
  })

/** The messages an administrator would see next to the fields. */
async function refusal(action: Promise<unknown>): Promise<string> {
  const error = await action.then(
    () => undefined,
    (reason: unknown) => reason,
  )
  const errors = (error as { data?: { errors?: { message: string; path: string }[] } })?.data
    ?.errors
  expect(errors, 'expected the change to be refused').toBeDefined()
  return (errors ?? []).map(({ path, message }) => `${path}: ${message}`).join('\n')
}

describe('site addresses', () => {
  it.each([
    ['https://example.pl', /without https/],
    ['example.pl:3000', /without https/],
    ['127.0.0.1', /IP address/],
    [ADMIN_HOST, /administration area/],
  ])('refuses %s with a clear message', async (host, message) => {
    const text = await refusal(createSite([newAddress(), host]))
    expect(text).toMatch(message)
    expect(text).toMatch(/^addresses\.1\.host:/)
  })

  it('refuses an address of another site, whatever the letter case', async () => {
    const address = newAddress()
    await createSite([address])
    expect(await refusal(createSite([address.toUpperCase()]))).toMatch(/another site/)
  })

  it('refuses the same address twice in one site', async () => {
    const address = newAddress()
    expect(await refusal(createSite([address, address]))).toMatch(/more than once/)
  })

  it('lets a site keep its own addresses and add one', async () => {
    const address = newAddress()
    const site = await createSite([address])
    const updated = await payload.update({
      collection: 'sites',
      id: site.id,
      data: { name: 'Renamed', addresses: [{ host: newAddress() }, { host: address }] },
    })
    expect(updated.addresses).toHaveLength(2)
  })

  it('gives an address to only one of two sites saved at the same time', async () => {
    const address = newAddress()
    const results = await Promise.allSettled([createSite([address]), createSite([address])])
    expect(results.map(({ status }) => status).sort()).toEqual(['fulfilled', 'rejected'])
    const { totalDocs } = await payload.count({
      collection: 'sites',
      where: { 'addresses.host': { equals: address } },
    })
    expect(totalDocs).toBe(1)
  })
})

describe('default language', () => {
  it('must be one of the offered languages', async () => {
    const site = await createSite()
    const change = payload.update({
      collection: 'sites',
      id: site.id,
      data: { defaultLanguage: 'de' },
    })
    expect(await refusal(change)).toMatch(/languages this site offers/)
  })

  it('must be complete on the published start page', async () => {
    const site = await createSite()
    const page = await createPage(site.id, 'published')
    const switchToUkrainian = () =>
      payload.update({ collection: 'sites', id: site.id, data: { defaultLanguage: 'uk' } })
    expect(await refusal(switchToUkrainian())).toMatch(/^defaultLanguage: .*Українська/)

    await payload.update({
      collection: 'start-pages',
      id: page.id,
      locale: 'uk',
      data: { ...pageText('Сторінка'), _status: 'published' },
    })
    await expect(switchToUkrainian()).resolves.toMatchObject({ defaultLanguage: 'uk' })
  })

  it('can change freely while the start page is only a draft', async () => {
    const site = await createSite()
    await createPage(site.id, 'draft')
    await expect(
      payload.update({ collection: 'sites', id: site.id, data: { defaultLanguage: 'uk' } }),
    ).resolves.toMatchObject({ defaultLanguage: 'uk' })
  })
})

describe('start pages', () => {
  it('cannot be published until the default language is complete', async () => {
    const site = await createSite()
    expect(await refusal(createPage(site.id, 'published', 'uk'))).toMatch(/Polski/)
    const { totalDocs } = await payload.count({
      collection: 'start-pages',
      where: { site: { equals: site.id } },
    })
    expect(totalDocs).toBe(0)
  })

  it('can be saved as an incomplete draft and published once complete', async () => {
    const site = await createSite()
    const page = await createPage(site.id, 'draft', 'uk')
    const publish = (data: object) =>
      payload.update({
        collection: 'start-pages',
        id: page.id,
        locale: 'pl',
        data: { ...data, _status: 'published' },
      })
    expect(await refusal(publish({ title: 'Tylko tytuł' }))).toMatch(/Polski/)
    await expect(publish(pageText('Strona'))).resolves.toMatchObject({ _status: 'published' })
  })

  it('cannot lose the default language while published', async () => {
    const site = await createSite()
    const page = await createPage(site.id, 'published')
    const change = payload.update({
      collection: 'start-pages',
      id: page.id,
      locale: 'pl',
      data: { description: '', _status: 'published' },
    })
    expect(await refusal(change)).toMatch(/Polski/)
  })

  it.each(['draft', 'published'] as const)('cannot move to another site (%s)', async (status) => {
    const [first, second] = [await createSite(), await createSite()]
    const page = await createPage(first.id, status)
    const move = payload.update({
      collection: 'start-pages',
      id: page.id,
      draft: status === 'draft',
      data: { site: second.id },
    })
    expect(await refusal(move)).toMatch(/^site: /)
  })

  it('are limited to one per site', async () => {
    const site = await createSite()
    await createPage(site.id, 'published')
    await expect(createPage(site.id, 'draft')).rejects.toThrow()
  })
})
