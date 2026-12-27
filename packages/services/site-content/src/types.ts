import type { Language } from '@repo/i18n'

export type Site = {
  id: string
  name: string
  /** The first address is the primary one, used in canonical links. */
  addresses: readonly [string, ...string[]]
  languages: readonly Language[]
  defaultLanguage: Language
  launched: boolean
}

/** `Body` stays generic so that this package never depends on a CMS format. */
export type StartPage<Body> = {
  title: string
  description: string
  body: Body
}

export type StartPageTranslations<Body> = Partial<Record<Language, StartPage<Body>>>

/** What the service needs from the outside. Implemented by an adapter. */
export interface SiteContentPort<Body> {
  findSiteByAddress(address: string): Promise<Site | null>
  /** Returns published content of this site only, with complete languages only. */
  findPublishedStartPage(siteId: string): Promise<StartPageTranslations<Body> | null>
}
