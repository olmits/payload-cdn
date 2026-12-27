import { publicTables } from '@repo/payload-content'
import { Client, escapeIdentifier, escapeLiteral } from 'pg'
import { getEnv } from '../src/env'

/**
 * Creates or updates the database user of the public application. It can read site content only: no
 * accounts, sessions or draft versions, and it can't change anything.
 */
const { READER_DATABASE_URL } = process.env
if (!READER_DATABASE_URL) {
  console.error('Missing or invalid settings: READER_DATABASE_URL. See .env.example.')
  process.exit(1)
}
const reader = new URL(READER_DATABASE_URL)
const role = escapeIdentifier(decodeURIComponent(reader.username))
const password = escapeLiteral(decodeURIComponent(reader.password))
const database = escapeIdentifier(reader.pathname.slice(1))
const tables = publicTables.map((table) => `public.${escapeIdentifier(table)}`).join(', ')

const client = new Client({ connectionString: getEnv().databaseUrl })
await client.connect()
try {
  const { rowCount } = await client.query('SELECT FROM pg_roles WHERE rolname = $1', [
    decodeURIComponent(reader.username),
  ])
  await client.query(`${rowCount ? 'ALTER' : 'CREATE'} ROLE ${role} LOGIN PASSWORD ${password}`)
  await client.query('BEGIN')
  await client.query(`ALTER ROLE ${role} SET default_transaction_read_only = on`)
  await client.query(`GRANT CONNECT ON DATABASE ${database} TO ${role}`)
  await client.query(`GRANT USAGE ON SCHEMA public TO ${role}`)
  // Start from nothing, so a table that is no longer public loses its access.
  await client.query(`REVOKE ALL ON ALL TABLES IN SCHEMA public FROM ${role}`)
  await client.query(`GRANT SELECT ON ${tables} TO ${role}`)
  await client.query('COMMIT')
  console.info('The public application can read site content.')
} finally {
  await client.end()
}
process.exit(0)
