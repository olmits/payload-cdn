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
