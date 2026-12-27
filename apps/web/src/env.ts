import { parseSettings, settingTypes } from '@repo/config'

export type Env = {
  databaseUrl: string
  publicScheme: 'http' | 'https'
  publicPort: number | undefined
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
      PUBLIC_SCHEME: settingTypes.scheme,
      PUBLIC_PORT: settingTypes.optionalPort,
    },
    process.env,
  )
  return {
    databaseUrl: settings.DATABASE_URL,
    publicScheme: settings.PUBLIC_SCHEME,
    publicPort: settings.PUBLIC_PORT,
  }
}
