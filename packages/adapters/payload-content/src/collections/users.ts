import { type CollectionConfig, ValidationError } from 'payload'
import { administrators, nobody } from '../access'

const MIN_PASSWORD_LENGTH = 15

export function createUsers({ secureCookies }: { secureCookies: boolean }): CollectionConfig {
  return {
    slug: 'users',
    admin: { useAsTitle: 'email' },
    access: {
      admin: ({ req }) => Boolean(req.user),
      read: administrators,
      create: administrators,
      update: administrators,
      delete: administrators,
      // A lock ends by itself after ten minutes, and unlocking would leave no audit record.
      unlock: nobody,
    },
    auth: {
      maxLoginAttempts: 5,
      lockTime: 10 * 60 * 1000,
      tokenExpiration: 2 * 60 * 60,
      useSessions: true,
      removeTokenFromResponses: true,
      cookies: { sameSite: 'Strict', secure: secureCookies },
    },
    hooks: {
      beforeValidate: [
        ({ data, req }) => {
          const password: unknown = data?.password
          if (typeof password === 'string' && password.length < MIN_PASSWORD_LENGTH) {
            const message = `Use at least ${MIN_PASSWORD_LENGTH} characters.`
            throw new ValidationError({ errors: [{ path: 'password', message }], req })
          }
          return data
        },
      ],
    },
    fields: [],
  }
}
