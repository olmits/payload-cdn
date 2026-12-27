import { randomUUID } from 'node:crypto'
import { setTimeout } from 'node:timers/promises'
import type { Migration, Payload } from 'payload'
import { Client } from 'pg'

const SERVER_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/postgres'
const ADMIN_ORIGIN = 'http://admin.localhost:3001'

async function runOnServer(sql: string): Promise<void> {
  const client = new Client({ connectionString: SERVER_URL })
  await client.connect()
  try {
    await client.query(sql)
  } finally {
    await client.end()
  }
}

/** Payload closes its connections in the background, so wait for them. */
async function dropDatabase(name: string): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await runOnServer(`DROP DATABASE ${name}`)
    } catch (error) {
      if (attempt === 50) throw error
      await setTimeout(100)
    }
  }
}

type Options = { method?: string; body?: unknown; cookie?: string; host?: string }

export type Cms = {
  payload: Payload
  /** Calls the real API handler, as the browser would. */
  api: (path: string, options?: Options) => Promise<Response>
  /** Signs in and returns the session cookie. */
  signIn: (email: string, password: string) => Promise<string>
  stop: () => Promise<void>
}

/** The real CMS configuration on an empty database with the committed migrations. */
export async function startCms(): Promise<Cms> {
  const name = `test_${randomUUID().replaceAll('-', '')}`
  await runOnServer(`CREATE DATABASE ${name}`)
  const url = new URL(SERVER_URL)
  url.pathname = `/${name}`
  Object.assign(process.env, {
    DATABASE_URL: url.href,
    PAYLOAD_SECRET: randomUUID(),
    ADMIN_ORIGIN,
    DISABLE_PAYLOAD_HMR: 'true',
    PAYLOAD_LOG_LEVEL: 'silent',
  })

  // Imported only now, because the configuration reads the settings above.
  const { default: config } = await import('@payload-config')
  const { migrations } = await import('@/migrations')
  const { getPayload } = await import('payload')
  const handlers = await import('@/app/(payload)/api/[...slug]/route')
  const payload = await getPayload({ config })
  payload.logger.level = 'silent'
  // The PostgreSQL migrations are more precisely typed than the general signature allows.
  await payload.db.migrate({ migrations: migrations as unknown as Migration[] })

  const api: Cms['api'] = (
    path,
    { method = 'GET', body, cookie, host = 'admin.localhost' } = {},
  ) => {
    const headers = new Headers({ host, origin: ADMIN_ORIGIN })
    if (cookie) headers.set('cookie', cookie)
    if (body !== undefined) headers.set('content-type', 'application/json')
    const target = new URL(`/api/${path}`, ADMIN_ORIGIN)
    // The admin interface always names the language. Without one, Payload can't store translated text.
    target.searchParams.set('locale', 'pl')
    const request = new Request(target, {
      method,
      headers,
      body: body === undefined ? null : JSON.stringify(body),
    })
    const slug = target.pathname.split('/').slice(2)
    const handler = handlers[method as 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE']
    return handler(request, { params: Promise.resolve({ slug }) })
  }

  return {
    payload,
    api,
    signIn: async (email, password) => {
      const response = await api('users/login', { method: 'POST', body: { email, password } })
      if (!response.ok) throw new Error(`Sign-in failed with status ${response.status}`)
      return response.headers.get('set-cookie')?.split(';')[0] ?? ''
    },
    stop: async () => {
      await payload.destroy()
      await dropDatabase(name)
    },
  }
}
