import { isLanguage, languageNames } from '@repo/i18n'
import { type AddressResult, validateAddress } from '@repo/site-content'
import type { CollectionBeforeValidateHook, PayloadRequest } from 'payload'
import { type StartPageDocument, toTranslations } from '../translations'
import { inTransactionOf, type Refusal, refuse } from './request'

const MESSAGES: Record<Extract<AddressResult, { ok: false }>['reason'], string> = {
  malformed: 'Enter only the host name, such as example.pl, without https://, a port or a path.',
  'ip-address': 'Enter a host name instead of an IP address.',
  'admin-host': 'This is the address of the administration area. Choose another one.',
}

type Address = { host?: unknown }

/** The unique index has the last word when two sites are saved at the same moment. */
export function validateSite(adminHost: string): CollectionBeforeValidateHook {
  return async ({ data, operation, originalDoc, req }) => {
    if (!data) return data
    // When a site is created or duplicated, there is no saved version to compare with.
    const saved = operation === 'update' ? originalDoc : undefined
    const errors: Refusal[] = []

    if (Array.isArray(data.addresses)) {
      const checked = checkAddresses(data.addresses, adminHost)
      errors.push(...checked.errors, ...(await findTaken(checked.hosts, saved?.id, req)))
      data.addresses = data.addresses.map((address: Address, index: number) => ({
        ...address,
        host: checked.hosts.get(index) ?? address.host,
      }))
    }

    if (saved && data.defaultLanguage && data.defaultLanguage !== saved.defaultLanguage) {
      errors.push(...(await checkDefaultLanguage(data.defaultLanguage, saved.id, req)))
    }

    if (errors.length > 0) refuse('sites', errors, req)
    return data
  }
}

function checkAddresses(addresses: Address[], adminHost: string) {
  const hosts = new Map<number, string>()
  const errors: Refusal[] = []
  addresses.forEach(({ host }, index) => {
    // An empty address is reported by the field itself.
    if (typeof host !== 'string' || host.trim() === '') return
    const path = `addresses.${index}.host`
    const result = validateAddress(host, adminHost)
    if (!result.ok) {
      errors.push({ path, message: MESSAGES[result.reason] })
    } else if ([...hosts.values()].includes(result.address)) {
      errors.push({ path, message: 'This address is listed more than once.' })
    } else {
      hosts.set(index, result.address)
    }
  })
  return { hosts, errors }
}

async function findTaken(
  hosts: Map<number, string>,
  siteId: number | string | undefined,
  req: PayloadRequest,
): Promise<Refusal[]> {
  if (hosts.size === 0) return []
  const { docs } = await req.payload.find({
    collection: 'sites',
    where: {
      and: [
        { 'addresses.host': { in: [...hosts.values()] } },
        ...(siteId === undefined ? [] : [{ id: { not_equals: siteId } }]),
      ],
    },
    depth: 0,
    pagination: false,
    overrideAccess: true,
    req: inTransactionOf(req),
  })
  const sites = docs as unknown as { addresses: { host: string }[] }[]
  const taken = new Set(sites.flatMap(({ addresses }) => addresses.map(({ host }) => host)))
  return [...hosts]
    .filter(([, host]) => taken.has(host))
    .map(([index]) => ({
      path: `addresses.${index}.host`,
      message: 'This address already belongs to another site.',
    }))
}

/** The bare address leads to the default language, so that page must exist. */
async function checkDefaultLanguage(
  language: unknown,
  siteId: number | string,
  req: PayloadRequest,
): Promise<Refusal[]> {
  if (typeof language !== 'string' || !isLanguage(language)) return []
  const { docs } = await req.payload.find({
    collection: 'start-pages',
    where: { and: [{ site: { equals: siteId } }, { _status: { equals: 'published' } }] },
    locale: 'all',
    draft: false,
    depth: 0,
    limit: 1,
    pagination: false,
    overrideAccess: true,
    req: inTransactionOf(req),
  })
  const page = docs[0] as unknown as StartPageDocument | undefined
  if (!page || toTranslations(page)[language]) return []
  const message = `First publish the start page with a title, description and body in ${languageNames[language]}.`
  return [{ path: 'defaultLanguage', message }]
}
