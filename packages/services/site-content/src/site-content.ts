import { isLanguage, type Language } from '@repo/i18n'
import { normalizeAddress } from './address'
import type { Site, SiteContentPort, StartPage, StartPageTranslations } from './types'

export async function resolveSite<Body>(
  port: SiteContentPort<Body>,
  hostHeader: string,
): Promise<Site | null> {
  const address = normalizeAddress(hostHeader)
  return address ? port.findSiteByAddress(address) : null
}

export type StartPageResult<Body> = {
  page: StartPage<Body>
  language: Language
  availableLanguages: Language[]
}

export async function getStartPage<Body>(
  port: SiteContentPort<Body>,
  site: Site,
  language: string,
): Promise<StartPageResult<Body> | null> {
  if (!isLanguage(language) || !site.languages.includes(language)) return null
  const translations = await port.findPublishedStartPage(site.id)
  const page = translations?.[language]
  if (!translations || !page) return null
  return { page, language, availableLanguages: listAvailable(site, translations) }
}

/** Where the bare address leads, or null when the default language has no page. */
export async function getDefaultLanguagePath<Body>(
  port: SiteContentPort<Body>,
  site: Site,
): Promise<string | null> {
  const result = await getStartPage(port, site, site.defaultLanguage)
  return result ? `/${result.language}` : null
}

function listAvailable<Body>(site: Site, translations: StartPageTranslations<Body>): Language[] {
  return site.languages.filter((language) => translations[language] !== undefined)
}
