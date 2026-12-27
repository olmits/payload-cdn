import type { Site } from '@repo/site-content'
import { getEnv } from './env'

/** Builds public links from the registered address, never from the request. */
export function siteUrl(site: Site, path: string): string {
  const { publicScheme, publicPort } = getEnv()
  const port = publicPort ? `:${publicPort}` : ''
  return new URL(path, `${publicScheme}://${site.addresses[0]}${port}`).href
}
