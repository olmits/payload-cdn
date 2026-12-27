import { z } from 'zod'

export const settingTypes = {
  databaseUrl: z.url({ protocol: /^postgres(ql)?$/ }),
  secret: z.string().min(32),
  /** An origin only: scheme, host and optional port. */
  origin: z.url({ protocol: /^https?$/ }).refine((value) => new URL(value).origin === value),
  scheme: z.enum(['http', 'https']),
  optionalPort: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.coerce.number().int().min(1).max(65_535).optional(),
  ),
}

/** Throws an error that names every faulty setting and never contains a value. */
export function parseSettings<Shape extends z.ZodRawShape>(
  shape: Shape,
  source: Record<string, string | undefined>,
): z.output<z.ZodObject<Shape>> {
  const result = z.object(shape).safeParse(source)
  if (result.success) return result.data
  const names = [...new Set(result.error.issues.map((issue) => String(issue.path[0])))]
  throw new Error(
    `Missing or invalid settings: ${names.join(', ')}. See .env.example for what each one needs.`,
  )
}

/** For startup. Next.js would keep running with bad settings and fail on each request. */
export function exitOnInvalidSettings(load: () => unknown): void {
  try {
    load()
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Invalid settings.')
    process.exit(1)
  }
}
