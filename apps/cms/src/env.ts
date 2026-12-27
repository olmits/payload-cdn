import { parseSettings, settingTypes } from '@repo/config'
import { normalizeAddress } from '@repo/site-content'

export type Env = {
  databaseUrl: string
  payloadSecret: string
  adminOrigin: string
  adminHost: string
  https: boolean
}

let cached: Env | undefined

export function getEnv(): Env {
  cached ??= loadEnv()
  return cached
}

function loadEnv(): Env {
  const settings = parseSettings(
    {
      DATABASE_URL: settingTypes.databaseUrl,
      PAYLOAD_SECRET: settingTypes.secret,
      ADMIN_ORIGIN: settingTypes.origin,
    },
    process.env,
  )
  const url = new URL(settings.ADMIN_ORIGIN)
  const adminHost = normalizeAddress(url.host)
  if (!adminHost) throw new Error('Missing or invalid settings: ADMIN_ORIGIN.')
  return {
    databaseUrl: settings.DATABASE_URL,
    payloadSecret: settings.PAYLOAD_SECRET,
    adminOrigin: settings.ADMIN_ORIGIN,
    adminHost,
    https: url.protocol === 'https:',
  }
}
