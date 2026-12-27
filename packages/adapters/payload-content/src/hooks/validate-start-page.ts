import { isLanguage, languageNames } from '@repo/i18n'
import type { CollectionAfterChangeHook, CollectionBeforeValidateHook } from 'payload'
import { type StartPageDocument, toTranslations } from '../translations'
import { idOf, inTransactionOf, refuse } from './request'

export const keepSite: CollectionBeforeValidateHook = ({ data, operation, originalDoc, req }) => {
  const current = operation === 'update' ? idOf(originalDoc?.site) : null
  if (current && data && 'site' in data && idOf(data.site) !== current) {
    const message = "A start page can't move to another site. Create a new page there instead."
    refuse('start-pages', [{ path: 'site', message }], req)
  }
  return data
}

/**
 * Checks the saved page, because the change itself holds only one language. A refusal undoes the
 * whole transaction, so visitors never see the incomplete page.
 */
export const requireDefaultLanguage: CollectionAfterChangeHook = async ({ doc, req }) => {
  if (doc._status !== 'published') return doc
  const query = { depth: 0, overrideAccess: true, req: inTransactionOf(req) } as const
  const page = (await req.payload.findByID({
    ...query,
    collection: 'start-pages',
    id: doc.id,
    locale: 'all',
    draft: false,
  })) as unknown as StartPageDocument & { site: number | string }
  const site = await req.payload.findByID({ ...query, collection: 'sites', id: page.site })
  const language = String((site as { defaultLanguage?: unknown }).defaultLanguage)
  if (isLanguage(language) && !toTranslations(page)[language]) {
    const message = `Fill in the title, description and body in ${languageNames[language]}, the site's default language, before publishing.`
    refuse('start-pages', [{ path: 'title', message }], req)
  }
  return doc
}
