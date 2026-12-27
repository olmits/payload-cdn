import { describe, expect, it } from 'vitest'
import { getDefaultLanguagePath, getStartPage, resolveSite } from './site-content'
import type { Site, SiteContentPort, StartPageTranslations } from './types'

const site: Site = {
  id: '1',
  name: 'JDG',
  addresses: ['jdg.localhost'],
  languages: ['pl', 'uk'],
  defaultLanguage: 'pl',
  launched: false,
}

const page = (title: string) => ({ title, description: `${title} description`, body: title })

function createPort(translations: StartPageTranslations<string> | null): SiteContentPort<string> {
  return {
    findSiteByAddress: async (address) => (site.addresses.includes(address) ? site : null),
    findPublishedStartPage: async (siteId) => (siteId === site.id ? translations : null),
  }
}

describe('resolveSite', () => {
  it('finds a site whatever the letter case or port', async () => {
    expect(await resolveSite(createPort(null), 'JDG.localhost:3000')).toEqual(site)
  })

  it.each(['unknown.example', 'not a host', ''])('returns null for %j', async (host) => {
    expect(await resolveSite(createPort(null), host)).toBeNull()
  })
})

describe('getStartPage', () => {
  it('returns the page and its available languages in the order the site lists them', async () => {
    const port = createPort({ uk: page('Привіт'), pl: page('Cześć') })
    expect(await getStartPage(port, site, 'uk')).toEqual({
      page: page('Привіт'),
      language: 'uk',
      availableLanguages: ['pl', 'uk'],
    })
  })

  it('returns null for a missing translation and does not offer it elsewhere', async () => {
    const port = createPort({ pl: page('Cześć') })
    expect(await getStartPage(port, site, 'uk')).toBeNull()
    expect((await getStartPage(port, site, 'pl'))?.availableLanguages).toEqual(['pl'])
  })

  it('ignores text in a language the site no longer offers', async () => {
    const port = createPort({ pl: page('Cześć'), de: page('Hallo') })
    expect(await getStartPage(port, site, 'de')).toBeNull()
    expect((await getStartPage(port, site, 'pl'))?.availableLanguages).toEqual(['pl'])
  })

  it.each(['fr', 'PL', '', 'constructor'])('returns null for the language %j', async (language) => {
    expect(await getStartPage(createPort({ pl: page('Cześć') }), site, language)).toBeNull()
  })

  it('returns null when nothing is published', async () => {
    expect(await getStartPage(createPort(null), site, 'pl')).toBeNull()
  })
})

describe('getDefaultLanguagePath', () => {
  it('points to the default language', async () => {
    expect(await getDefaultLanguagePath(createPort({ pl: page('Cześć') }), site)).toBe('/pl')
  })

  it.each([null, { uk: page('Привіт') }])(
    'returns null when the default language is not available',
    async (translations) => {
      expect(await getDefaultLanguagePath(createPort(translations), site)).toBeNull()
    },
  )
})
