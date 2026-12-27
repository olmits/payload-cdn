import type { SiteContentPort } from '@repo/site-content'
import type { Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createSiteContentAdapter, type RichTextBody } from '../../src/index'
import { pageText, richText } from './content'
import { startTestPayload } from './database'

let payload: Payload
let stop: () => Promise<void>
let port: SiteContentPort<RichTextBody>
const siteIds: Record<'first' | 'second' | 'empty', string> = { first: '', second: '', empty: '' }
let firstPageId: number | string

async function createSite(name: string, address: string) {
  const site = await payload.create({
    collection: 'sites',
    data: {
      name,
      addresses: [{ host: address }],
      languages: ['pl', 'uk'],
      defaultLanguage: 'pl',
      launched: false,
    },
  })
  return String(site.id)
}

async function publishPage(siteId: string, title: string) {
  const page = await payload.create({
    collection: 'start-pages',
    locale: 'pl',
    data: { site: Number(siteId), ...pageText(title), _status: 'published' },
  })
  return page.id
}

beforeAll(async () => {
  const started = await startTestPayload()
  payload = started.payload
  stop = started.stop
  port = createSiteContentAdapter(payload)

  siteIds.first = await createSite('First', 'First.localhost:3000')
  siteIds.second = await createSite('Second', 'second.localhost')
  siteIds.empty = await createSite('Empty', 'empty.localhost')
  firstPageId = await publishPage(siteIds.first, 'First')
  await publishPage(siteIds.second, 'Second')
})

afterAll(async () => {
  await stop?.()
})

describe('sites', () => {
  it('finds a site by its normalized address, with only the agreed fields', async () => {
    expect(await port.findSiteByAddress('first.localhost')).toEqual({
      id: siteIds.first,
      name: 'First',
      addresses: ['first.localhost'],
      languages: ['pl', 'uk'],
      defaultLanguage: 'pl',
      launched: false,
    })
  })

  it('returns null for an unknown address', async () => {
    expect(await port.findSiteByAddress('unknown.localhost')).toBeNull()
  })
})

describe('start pages', () => {
  it.each(['first', 'second'] as const)('returns only the %s site page', async (name) => {
    const translations = await port.findPublishedStartPage(siteIds[name])
    expect(translations?.pl?.title.toLowerCase()).toBe(name)
  })

  it('returns only the agreed fields', async () => {
    const translations = await port.findPublishedStartPage(siteIds.first)
    expect(Object.keys(translations?.pl ?? {}).sort()).toEqual(['body', 'description', 'title'])
  })

  it('returns nothing for a site without a page, even when other sites have one', async () => {
    expect(await port.findPublishedStartPage(siteIds.empty)).toBeNull()
  })

  it('leaves out a language until all of its text is filled in', async () => {
    await payload.update({
      collection: 'start-pages',
      id: firstPageId,
      locale: 'uk',
      data: { title: 'Перший', body: richText('   '), _status: 'published' },
    })
    expect(Object.keys((await port.findPublishedStartPage(siteIds.first)) ?? {})).toEqual(['pl'])

    await payload.update({
      collection: 'start-pages',
      id: firstPageId,
      locale: 'uk',
      data: { ...pageText('Перший'), _status: 'published' },
    })
    const translations = await port.findPublishedStartPage(siteIds.first)
    expect(Object.keys(translations ?? {}).sort()).toEqual(['pl', 'uk'])
  })

  it('keeps returning the published version while a newer draft exists', async () => {
    await payload.update({
      collection: 'start-pages',
      id: firstPageId,
      locale: 'pl',
      draft: true,
      data: { title: 'Secret draft', _status: 'draft' },
    })
    const translations = await port.findPublishedStartPage(siteIds.first)
    expect(translations?.pl?.title).toBe('First')
  })

  it('returns nothing for a page that was never published', async () => {
    const siteId = await createSite('Draft', 'draft.localhost')
    await payload.create({
      collection: 'start-pages',
      locale: 'pl',
      draft: true,
      data: { site: Number(siteId), ...pageText('Draft'), _status: 'draft' },
    })
    expect(await port.findPublishedStartPage(siteId)).toBeNull()
  })

  it.each(['javascript:alert(1)', 'data:text/html,x', '//example.com', ' javascript:alert(1)'])(
    'refuses to save the link %s',
    async (link) => {
      await expect(
        payload.update({
          collection: 'start-pages',
          id: firstPageId,
          locale: 'pl',
          data: { body: richText('Link', link), _status: 'published' },
        }),
      ).rejects.toThrow()
    },
  )

  it('saves an https link', async () => {
    await expect(
      payload.update({
        collection: 'start-pages',
        id: firstPageId,
        locale: 'pl',
        data: { body: richText('Link', 'https://example.com/a?b=c'), _status: 'published' },
      }),
    ).resolves.toBeDefined()
  })
})
