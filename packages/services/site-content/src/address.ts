import { isIP } from 'node:net'
import { domainToASCII } from 'node:url'

const LABEL = /^[a-z0-9_]([a-z0-9_-]{0,61}[a-z0-9_])?$/

/**
 * Turns a Host header or typed address into the form used for storage and lookup: lower case, no
 * port, ASCII. Returns null when it is not a host name.
 */
export function normalizeAddress(input: string): string | null {
  const match = /^([^\s:/?#@\\,]+)(?::\d{1,5})?$/.exec(input)
  if (!match?.[1]) return null
  const host = domainToASCII(match[1]).toLowerCase()
  if (host.length === 0 || host.length > 253) return null
  return host.split('.').every((label) => LABEL.test(label)) ? host : null
}

export type AddressResult =
  { ok: true; address: string } | { ok: false; reason: 'malformed' | 'ip-address' | 'admin-host' }

/** Checks an address that an administrator typed for a site. A port is refused, not removed. */
export function validateAddress(input: string, adminHost: string): AddressResult {
  const typed = input.trim()
  const address = typed.includes(':') ? null : normalizeAddress(typed)
  if (!address) return { ok: false, reason: 'malformed' }
  if (isIP(address)) return { ok: false, reason: 'ip-address' }
  if (address === normalizeAddress(adminHost)) return { ok: false, reason: 'admin-host' }
  return { ok: true, address }
}
