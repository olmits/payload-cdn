export const WEB_PORT = 3100
export const CMS_PORT = 3101
export const BROKEN_WEB_PORT = 3102

const serverUrl =
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/postgres'

function databaseUrl(credentials?: { username: string; password: string }): string {
  const url = new URL(serverUrl)
  url.pathname = '/payload_cms_e2e'
  return Object.assign(url, credentials).href
}

// A separate database, database user and ports, so tests never touch development content.
export const readerUrl = databaseUrl({ username: 'web_reader_e2e', password: 'web_reader_e2e' })

export const cmsEnv = {
  DATABASE_URL: databaseUrl(),
  READER_DATABASE_URL: readerUrl,
  PAYLOAD_SECRET: 'end-to-end-tests-only-not-a-real-secret',
  ADMIN_ORIGIN: `http://admin.localhost:${CMS_PORT}`,
}

export const webEnv = {
  DATABASE_URL: readerUrl,
  PUBLIC_SCHEME: 'http',
  PUBLIC_PORT: String(WEB_PORT),
}

/** The admin tests run their own CMS, so that they can stop it. */
export const STOPPABLE_CMS_PORT = 3103

export const administrator = {
  email: 'admin@example.com',
  password: 'end-to-end-test-password',
}

export const maintenanceUrl = serverUrl
