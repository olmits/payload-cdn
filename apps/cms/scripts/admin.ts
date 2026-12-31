import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import config from '@payload-config'
import { getPayload, ValidationError } from 'payload'
import { createAdministrator, resetPassword } from '../src/administrators'

/**
 * Creates an administrator or sets a new password. The password is typed at a hidden prompt, so it
 * never ends up in the shell history or the process list.
 */
const actions = {
  create: { run: createAdministrator, done: 'The administrator was created.' },
  'reset-password': {
    run: resetPassword,
    done: 'The password was changed, and all sessions of this account were ended.',
  },
}

let hidden = false
const output = new Writable({
  write(chunk, _encoding, callback) {
    if (!hidden) process.stdout.write(chunk)
    callback()
  },
})
const terminal = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY })
// Reading line by line also works when the answers come from a pipe.
const lines = terminal[Symbol.asyncIterator]()

async function ask(question: string, options = { hidden: false }): Promise<string> {
  process.stdout.write(question)
  hidden = options.hidden
  const { value } = await lines.next()
  hidden = false
  if (options.hidden) process.stdout.write('\n')
  return value ?? ''
}

async function main(): Promise<string> {
  const action = actions[process.argv.at(-1) as keyof typeof actions]
  if (!action) throw new Error('Use pnpm admin:create or pnpm admin:reset-password.')

  const email = (await ask('Email: ')).trim()
  const password = await ask('Password (at least 15 characters): ', { hidden: true })
  if ((await ask('Repeat the password: ', { hidden: true })) !== password) {
    throw new Error('The passwords are different. Nothing was changed.')
  }
  await action.run(await getPayload({ config }), email, password)
  return action.done
}

try {
  console.info(await main())
  process.exit(0)
} catch (error) {
  const reasons = error instanceof ValidationError ? error.data.errors : [error as Error]
  for (const { message } of reasons) console.error(message)
  process.exit(1)
}
