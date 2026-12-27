import { randomUUID } from 'node:crypto'
import { setTimeout } from 'node:timers/promises'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { buildConfig, getPayload, type Payload } from 'payload'
import { Client } from 'pg'
import { createCollections, payloadLanguages } from '../../src/index'

export const ADMIN_HOST = 'admin.localhost'

const SERVER_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/postgres'

async function runOnServer(sql: string): Promise<void> {
  const client = new Client({ connectionString: SERVER_URL })
  await client.connect()
  try {
    await client.query(sql)
  } finally {
    await client.end()
  }
}

/** Payload closes its connections in the background, so wait for them instead of cutting them off. */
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

/** Gives a test file its own empty database, so files can run in parallel. */
export async function startTestPayload(): Promise<{ payload: Payload; stop: () => Promise<void> }> {
  const name = `test_${randomUUID().replaceAll('-', '')}`
  await runOnServer(`CREATE DATABASE ${name}`)
  const url = new URL(SERVER_URL)
  url.pathname = `/${name}`

  const payload = await getPayload({
    key: name,
    config: buildConfig({
      secret: randomUUID(),
      telemetry: false,
      logger: { options: { level: 'silent' } },
      // Syncing the schema is safe here: the database exists only for this test file.
      db: postgresAdapter({ pool: { connectionString: url.href }, push: true }),
      localization: payloadLanguages,
      collections: createCollections({ secureCookies: false, adminHost: ADMIN_HOST }),
    }),
  })

  return {
    payload,
    stop: async () => {
      await payload.destroy()
      await dropDatabase(name)
    },
  }
}
