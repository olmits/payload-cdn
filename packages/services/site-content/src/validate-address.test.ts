import { describe, expect, it } from 'vitest'
import { validateAddress } from './address'

const ADMIN_HOST = 'admin.example.pl'

describe('validateAddress', () => {
  it.each([
    ['example.pl', 'example.pl'],
    ['  Example.PL ', 'example.pl'],
    ['jdg.localhost', 'jdg.localhost'],
    ['żółw.pl', 'xn--w-uga1v8h.pl'],
    ['1.example.pl', '1.example.pl'],
  ])('accepts %j as %s', (input, address) => {
    expect(validateAddress(input, ADMIN_HOST)).toEqual({ ok: true, address })
  })

  it.each([
    '',
    ' ',
    'https://example.pl',
    'example.pl/',
    'example.pl/path',
    'example.pl:3000',
    'user@example.pl',
    'exa mple.pl',
    'example..pl',
    '-example.pl',
  ])('refuses the malformed address %j', (input) => {
    expect(validateAddress(input, ADMIN_HOST)).toEqual({ ok: false, reason: 'malformed' })
  })

  it.each(['127.0.0.1', '127.1', '2130706433', '0x7f.1', '999.999.999.999', '[::1]', '::1'])(
    'refuses the IP address %s',
    (input) => {
      expect(validateAddress(input, ADMIN_HOST).ok).toBe(false)
    },
  )

  it('names IP addresses as the reason', () => {
    expect(validateAddress('127.0.0.1', ADMIN_HOST)).toEqual({ ok: false, reason: 'ip-address' })
  })

  it.each([ADMIN_HOST, 'ADMIN.example.pl'])('refuses the admin address %s', (input) => {
    expect(validateAddress(input, ADMIN_HOST)).toEqual({ ok: false, reason: 'admin-host' })
  })
})
