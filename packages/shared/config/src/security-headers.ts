type Options = {
  nonce: string
  /** Turns on HSTS. */
  https: boolean
  /** The development server needs eval, injected styles and a socket to reload pages. */
  development: boolean
}

export const POLICY_HEADER = 'Content-Security-Policy'

/** Headers for every HTML response. Next.js adds the nonce to its own scripts. */
export function createSecurityHeaders({ nonce, https, development }: Options): [string, string][] {
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ''}`,
    `style-src 'self'${development ? " 'unsafe-inline'" : ''}`,
    `connect-src 'self'${development ? ' ws:' : ''}`,
    "img-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join('; ')
  const headers: [string, string][] = [
    [POLICY_HEADER, policy],
    ['X-Content-Type-Options', 'nosniff'],
    ['Referrer-Policy', 'strict-origin-when-cross-origin'],
    ['Permissions-Policy', 'camera=(), microphone=(), geolocation=()'],
  ]
  if (https) headers.push(['Strict-Transport-Security', 'max-age=63072000; includeSubDomains'])
  return headers
}
