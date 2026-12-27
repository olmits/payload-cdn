import type { CollectionConfig } from 'payload'
import { sites } from './sites'
import { startPages } from './start-pages'
import { createUsers } from './users'

export type CollectionOptions = {
  /** Sends session cookies over HTTPS only. Turn off for local development alone. */
  secureCookies: boolean
}

export function createCollections(options: CollectionOptions): CollectionConfig[] {
  return [sites, startPages, createUsers(options)]
}
