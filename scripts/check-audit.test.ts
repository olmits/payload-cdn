import { describe, expect, test } from 'vitest'
import { type Advisory, findProblems } from './check-audit'

const TODAY = '2026-06-15'

const high: Advisory = {
  id: 'GHSA-aaaa-bbbb-cccc',
  severity: 'high',
  module: 'example',
  title: 'Something bad',
}

const exception = {
  advisory: high.id,
  reason: 'The affected function is never called.',
  expires: '2026-07-01',
}

describe('without exceptions', () => {
  test.each(['high', 'critical'])('a %s vulnerability is a problem', (severity) => {
    const problems = findProblems([{ ...high, severity }], [], TODAY)
    expect(problems).toHaveLength(1)
    expect(problems[0]).toContain(high.id)
    expect(problems[0]).toContain('example')
  })

  test.each(['info', 'low', 'moderate'])('a %s vulnerability is not a problem', (severity) => {
    expect(findProblems([{ ...high, severity }], [], TODAY)).toEqual([])
  })
})

describe('with exceptions', () => {
  test('a valid exception covers its vulnerability', () => {
    expect(findProblems([high], [exception], TODAY)).toEqual([])
  })

  test('an exception covers only its own vulnerability', () => {
    const other = { ...high, id: 'GHSA-xxxx-yyyy-zzzz' }
    const problems = findProblems([high, other], [exception], TODAY)
    expect(problems).toHaveLength(1)
    expect(problems[0]).toContain(other.id)
  })

  test('an exception still counts on its last day', () => {
    expect(findProblems([high], [{ ...exception, expires: TODAY }], TODAY)).toEqual([])
  })

  test('an expired exception is a problem, even when the vulnerability is gone', () => {
    const expired = { ...exception, expires: '2026-06-14' }
    expect(findProblems([], [expired], TODAY)).toEqual([expect.stringContaining('expired')])
  })

  test('an expired exception no longer covers its vulnerability', () => {
    const expired = { ...exception, expires: '2026-06-14' }
    expect(findProblems([high], [expired], TODAY)).toHaveLength(2)
  })

  test.each([
    ['no reason', { ...exception, reason: ' ' }],
    ['no expiry date', { advisory: high.id, reason: 'Because' }],
    ['an impossible date', { ...exception, expires: '2026-02-31' }],
    ['an unclear date', { ...exception, expires: '1 July 2026' }],
    ['no advisory', { reason: 'Because', expires: '2026-07-01' }],
    ['a misspelled field', { ...exception, expiry: '2026-07-01' }],
  ])('an exception with %s is refused and covers nothing', (_, incomplete) => {
    const problems = findProblems([high], [incomplete], TODAY)
    expect(problems).toHaveLength(2)
    expect(problems.join()).toContain('incomplete')
  })

  test('a file that is not a list is refused', () => {
    expect(findProblems([], { advisory: high.id }, TODAY)).toHaveLength(1)
  })
})
