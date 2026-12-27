import { createSiteContentReader } from '@repo/payload-content'
import { getDefaultLanguagePath, getStartPage, resolveSite, type Site } from '@repo/site-content'
import { headers } from 'next/headers'
import { cache } from 'react'
import { getEnv } from './env'

// `cache` keeps each result for one request, so the layout, metadata and page share one query.

const getPort = cache(async () => {
  const port = await createSiteContentReader({ databaseUrl: getEnv().databaseUrl })
  return { ...port, findPublishedStartPage: cache(port.findPublishedStartPage) }
})

export const getCurrentSite = cache(async (): Promise<Site | null> => {
  const host = (await headers()).get('host') ?? ''
  return resolveSite(await getPort(), host)
})

/**
 * For layouts and titles. They must not fail: an error there would skip the site's own error page.
 * The page itself loads the same data, so a failure is still reported.
 */
export async function getCurrentSiteForLayout(): Promise<Site | null> {
  return getCurrentSite().catch(() => null)
}

export const loadStartPage = cache(async (language: string) => {
  const site = await getCurrentSite()
  const result = site && (await getStartPage(await getPort(), site, language))
  return result ? { site, ...result } : null
})

export async function loadDefaultLanguagePath(): Promise<string | null> {
  const site = await getCurrentSite()
  return site && getDefaultLanguagePath(await getPort(), site)
}
