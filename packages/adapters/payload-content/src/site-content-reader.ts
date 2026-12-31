import { randomUUID } from 'node:crypto'
import { postgresAdapter } from '@payloadcms/db-postgres'
import type { SiteContentPort } from '@repo/site-content'
import { buildConfig, getPayload } from 'payload'
import { createCollections } from './collections'
import { payloadLanguages } from './languages'
import type { RichTextBody } from './rich-text'
import { createSiteContentAdapter } from './site-content-adapter'

/**
 * Tables the public application may read. After adding public content, list its tables here. They
 * must not include accounts, sessions or draft versions (tables that start with an underscore).
 */
export const publicTables = [
  'sites',
  'sites_addresses',
  'sites_languages',
  'start_pages',
  'start_pages_locales',
] as const

/**
 * Reads site content straight from the database, so public sites keep working while the CMS is
 * down. Payload serves only as a library here: no admin interface, no API and no sign-in.
 */
export async function createSiteContentReader(options: {
  databaseUrl: string
}): Promise<SiteContentPort<RichTextBody>> {
  const payload = await getPayload({
    key: 'site-content-reader',
    config: buildConfig({
      // Payload requires a secret, but nothing is signed here. The CMS secret stays in the CMS.
      secret: randomUUID(),
      telemetry: false,
      graphQL: { disable: true },
      typescript: { autoGenerate: false },
      localization: payloadLanguages,
      // These options matter only for signing in and saving, which never happen here.
      collections: createCollections({ secureCookies: true, adminHost: '' }),
      db: postgresAdapter({ pool: { connectionString: options.databaseUrl }, push: false }),
    }),
  })
  return createSiteContentAdapter(payload)
}
