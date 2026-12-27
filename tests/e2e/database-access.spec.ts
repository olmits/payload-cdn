import { expect, test } from '@playwright/test'
import { Client } from 'pg'
import { readerUrl } from './environment'

let client: Client

test.beforeAll(async () => {
  client = new Client({ connectionString: readerUrl })
  await client.connect()
})

test.afterAll(async () => {
  await client.end()
})

test('the public application can read published site content', async () => {
  const { rows } = await client.query('SELECT name FROM sites')
  expect(rows).toContainEqual({ name: 'JDG' })
})

for (const table of [
  'users',
  'users_sessions',
  '_start_pages_v',
  'audit_log',
  'payload_preferences',
]) {
  test(`the public application can't read ${table}`, async () => {
    await expect(client.query(`SELECT * FROM ${table}`)).rejects.toThrow(/permission denied/)
  })
}

test("the public application can't change content, even in a writable transaction", async () => {
  await client.query('SET default_transaction_read_only = off')
  await expect(client.query("UPDATE sites SET name = 'x'")).rejects.toThrow(/permission denied/)
  await expect(client.query('DELETE FROM start_pages')).rejects.toThrow(/permission denied/)
  await expect(client.query('CREATE TABLE x (id int)')).rejects.toThrow(/permission denied/)
})
