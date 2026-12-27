import type { Payload } from 'payload'

// Used from the command line only. The API can't create the first account or reset a password.

export function createAdministrator(payload: Payload, email: string, password: string) {
  return payload.create({ collection: 'users', data: { email, password } })
}

/** Payload also ends every session of the account when its password changes. */
export async function resetPassword(payload: Payload, email: string, password: string) {
  const { docs } = await payload.find({
    collection: 'users',
    where: { email: { equals: email.toLowerCase() } },
    limit: 1,
  })
  const user = docs[0]
  if (!user) throw new Error('No administrator has this email address.')
  return payload.update({
    collection: 'users',
    id: user.id,
    data: { password, loginAttempts: 0, lockUntil: null },
  })
}
