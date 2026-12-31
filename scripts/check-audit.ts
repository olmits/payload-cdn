import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

// Fails on known high and critical vulnerabilities, unless audit-exceptions.json holds a valid exception.

export type Advisory = { id: string; severity: string; module: string; title: string }
type Exception = { advisory: string; reason: string; expires: string }

const BLOCKING = ['high', 'critical']

export function findProblems(
  advisories: readonly Advisory[],
  exceptions: unknown,
  today: string,
): string[] {
  if (!Array.isArray(exceptions)) return ['audit-exceptions.json must contain a list.']

  const problems: string[] = []
  const covered = new Set<string>()

  exceptions.forEach((exception: unknown, index) => {
    if (!isException(exception)) {
      problems.push(
        `Exception ${index + 1} is incomplete. It needs exactly "advisory", "reason" and "expires" (YYYY-MM-DD).`,
      )
    } else if (exception.expires < today) {
      problems.push(`The exception for ${exception.advisory} expired on ${exception.expires}.`)
    } else {
      covered.add(exception.advisory)
    }
  })

  for (const { id, severity, module, title } of advisories) {
    if (BLOCKING.includes(severity) && !covered.has(id)) {
      problems.push(`${severity}: ${module}: ${title} (https://github.com/advisories/${id})`)
    }
  }
  return problems
}

function isException(value: unknown): value is Exception {
  if (typeof value !== 'object' || value === null) return false
  const { advisory, reason, expires, ...unknownFields } = value as Record<string, unknown>
  return (
    isText(advisory) &&
    isText(reason) &&
    isText(expires) &&
    isDate(expires) &&
    Object.keys(unknownFields).length === 0
  )
}

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''

function isDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

function readAdvisories(): Advisory[] {
  // pnpm exits with 1 when it finds anything, so the output decides, not the exit code.
  const { stdout } = spawnSync('pnpm', ['audit', '--json'], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
  let advisories: unknown
  try {
    advisories = JSON.parse(stdout).advisories
  } catch {}
  // Without this check, an unreachable registry would look like a clean result.
  if (typeof advisories !== 'object' || advisories === null) {
    throw new Error('pnpm audit returned no result. Is the registry reachable?')
  }
  return Object.values(advisories).map((advisory) => ({
    id: advisory.github_advisory_id,
    severity: advisory.severity,
    module: advisory.module_name,
    title: advisory.title,
  }))
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const exceptions = JSON.parse(readFileSync('audit-exceptions.json', 'utf8'))
  const today = new Date().toISOString().slice(0, 10)
  const problems = findProblems(readAdvisories(), exceptions, today)
  for (const problem of problems) console.error(problem)
  if (problems.length > 0) process.exit(1)
  console.log('No unaccepted high or critical vulnerabilities.')
}
