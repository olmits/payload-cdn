import { describe, expect, it } from 'vitest'
import { parseSettings, settingTypes } from './settings'

const shape = {
  DATABASE_URL: settingTypes.databaseUrl,
  SECRET: settingTypes.secret,
  ORIGIN: settingTypes.origin,
  SCHEME: settingTypes.scheme,
  PORT: settingTypes.optionalPort,
}

const valid = {
  DATABASE_URL: 'postgres://user:db-password@localhost:5432/app',
  SECRET: 'a-secret-that-is-at-least-32-characters',
  ORIGIN: 'http://admin.localhost:3001',
  SCHEME: 'http',
  PORT: '3000',
}

describe('parseSettings', () => {
  it('accepts valid settings', () => {
    expect(parseSettings(shape, valid)).toEqual({ ...valid, PORT: 3000 })
  })

  it('treats an empty port as no port', () => {
    expect(parseSettings(shape, { ...valid, PORT: '' }).PORT).toBeUndefined()
  })

  it.each(['DATABASE_URL', 'SECRET', 'ORIGIN', 'SCHEME'])('names %s when it is missing', (name) => {
    expect(() => parseSettings(shape, { ...valid, [name]: undefined })).toThrow(name)
  })

  it.each([
    ['DATABASE_URL', 'mysql://user:leaked-value@localhost/app'],
    ['SECRET', 'leaked-value'],
    ['ORIGIN', 'http://admin.localhost/leaked-value'],
    ['SCHEME', 'leaked-value'],
    ['PORT', 'leaked-value'],
  ])('names an invalid %s without showing its value', (name, value) => {
    let message = ''
    try {
      parseSettings(shape, { ...valid, [name]: value })
    } catch (error) {
      message = String(error)
    }
    expect(message).toContain(name)
    expect(message).not.toContain('leaked-value')
  })
})
