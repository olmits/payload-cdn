import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { createCollections, payloadLanguages } from '@repo/payload-content'
import { buildConfig } from 'payload'
import { getEnv } from './env'

const env = getEnv()
const directory = path.dirname(fileURLToPath(import.meta.url))

export default buildConfig({
  secret: env.payloadSecret,
  serverURL: env.adminOrigin,
  // Only pages on the admin host may use a session cookie, and no other site may call the API.
  csrf: [env.adminOrigin],
  cors: [],
  graphQL: { disable: true },
  telemetry: false,
  admin: {
    user: 'users',
    // The standard setting asks gravatar.com for a picture, using a hash of the email address.
    avatar: 'default',
    importMap: { baseDir: directory },
  },
  localization: payloadLanguages,
  collections: createCollections({ secureCookies: env.https, adminHost: env.adminHost }),
  db: postgresAdapter({
    pool: { connectionString: env.databaseUrl },
    // The schema changes only through committed migrations.
    push: false,
    migrationDir: path.join(directory, 'migrations'),
  }),
  typescript: { outputFile: path.join(directory, 'payload-types.ts') },
})
