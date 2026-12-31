import type { CollectionConfig } from 'payload'
import { withAudit } from '../hooks/audit'
import { auditLog } from './audit-log'
import { createSites } from './sites'
import { startPages } from './start-pages'
import { createUsers } from './users'

export type CollectionOptions = {
  /** Sends session cookies over HTTPS only. Turn off for local development alone. */
  secureCookies: boolean
  /** The address of the administration area, which no site may use. */
  adminHost: string
}

export function createCollections(options: CollectionOptions): CollectionConfig[] {
  return [...[createSites(options), startPages, createUsers(options)].map(withAudit), auditLog]
}
