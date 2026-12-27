import { createSecurityHeaders, POLICY_HEADER } from '@repo/config'
import { type NextRequest, NextResponse } from 'next/server'
import { getEnv } from './env'

export function proxy(request: NextRequest): NextResponse {
  const securityHeaders = createSecurityHeaders({
    nonce: btoa(crypto.randomUUID()),
    https: getEnv().publicScheme === 'https',
    development: process.env.NODE_ENV === 'development',
  })
  // Next.js reads the nonce from the policy in the request.
  const headers = new Headers(request.headers)
  for (const [name, value] of securityHeaders) if (name === POLICY_HEADER) headers.set(name, value)
  const response = NextResponse.next({ request: { headers } })
  for (const [name, value] of securityHeaders) response.headers.set(name, value)
  return response
}

export const config = {
  // Everything except built assets, which are the same for every host.
  matcher: '/((?!_next/static/|_next/image).*)',
}
