import { normalizeAddress } from '@repo/site-content'
import { getEnv } from './env'

/** The proxy checks this too. Payload's own routes repeat it in case the proxy is bypassed. */
export function isAdminHost(host: string | null): boolean {
  return normalizeAddress(host ?? '') === getEnv().adminHost
}
