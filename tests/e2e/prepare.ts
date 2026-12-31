import { execFileSync } from 'node:child_process'
import { Client } from 'pg'
import { administrator, cmsEnv, maintenanceUrl } from './environment'

// Recreates the end-to-end database, then applies the real migrations and the sample content.
const name = new URL(cmsEnv.DATABASE_URL).pathname.slice(1)
const client = new Client({ connectionString: maintenanceUrl })
await client.connect()
await client.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`)
await client.query(`CREATE DATABASE ${name}`)
await client.end()

for (const script of ['db:migrate', 'db:seed']) {
  execFileSync('pnpm', ['run', script], { stdio: 'inherit', env: { ...process.env, ...cmsEnv } })
}

const { email, password } = administrator
execFileSync('pnpm', ['run', 'admin:create'], {
  input: `${email}\n${password}\n${password}\n`,
  stdio: ['pipe', 'inherit', 'inherit'],
  env: { ...process.env, ...cmsEnv },
})
