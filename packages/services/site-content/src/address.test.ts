import { describe, expect, it } from 'vitest'
import { normalizeAddress } from './address'

describe('normalizeAddress', () => {
  it.each([
    ['example.pl', 'example.pl'],
    ['EXAMPLE.pl', 'example.pl'],
    ['example.pl:3000', 'example.pl'],
    ['jdg.localhost:3000', 'jdg.localhost'],
    ['żółw.pl', 'xn--w-uga1v8h.pl'],
  ])('turns %s into %s', (input, expected) => {
    expect(normalizeAddress(input)).toBe(expected)
  })

  it.each([
    '',
    ' ',
    'https://example.pl',
    'example.pl/path',
    'user@example.pl',
    'example.pl?x=1',
    'example.pl#x',
    'example.pl, other.pl',
    'exa mple.pl',
    'example.pl:port',
    '-example.pl',
    'example..pl',
    `${'a'.repeat(64)}.pl`,
  ])('refuses %j', (input) => {
    expect(normalizeAddress(input)).toBeNull()
  })
})
