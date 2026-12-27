import { isLanguage } from '@repo/i18n'
import type { Site, SiteContentPort } from '@repo/site-content'
import type { Payload } from 'payload'
import type { RichTextBody } from './rich-text'
import { type StartPageDocument, toTranslations } from './translations'

type SiteDocument = {
  id: number | string
  name: string
  addresses: { host: string }[]
  languages: string[]
  defaultLanguage: string
  launched: boolean
}

/**
 * The only code that reads content for visitors. It bypasses Payload's access rules, which refuse
 * visitors everything, so each query here must filter by site and publication status itself.
 */
export function createSiteContentAdapter(payload: Payload): SiteContentPort<RichTextBody> {
  return {
    async findSiteByAddress(address) {
      const { docs } = await payload.find({
        collection: 'sites',
        where: { 'addresses.host': { equals: address } },
        limit: 1,
        depth: 0,
        pagination: false,
        overrideAccess: true,
      })
      const site = docs[0] as unknown as SiteDocument | undefined
      return site ? toSite(site) : null
    },

    async findPublishedStartPage(siteId) {
      const { docs } = await payload.find({
        collection: 'start-pages',
        where: { and: [{ site: { equals: siteId } }, { _status: { equals: 'published' } }] },
        locale: 'all',
        draft: false,
        limit: 1,
        depth: 0,
        pagination: false,
        overrideAccess: true,
      })
      const page = docs[0] as unknown as StartPageDocument | undefined
      return page ? toTranslations(page) : null
    },
  }
}

function toSite(site: SiteDocument): Site | null {
  const [primary, ...others] = site.addresses.map(({ host }) => host)
  if (!primary || !isLanguage(site.defaultLanguage)) return null
  return {
    id: String(site.id),
    name: site.name,
    addresses: [primary, ...others],
    languages: site.languages.filter(isLanguage),
    defaultLanguage: site.defaultLanguage,
    launched: site.launched,
  }
}
