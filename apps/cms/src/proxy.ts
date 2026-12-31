import { createSecurityHeaders, POLICY_HEADER } from '@repo/config'
import { type NextRequest, NextResponse } from 'next/server'
import { isAdminHost } from './admin-host'
import { getEnv } from './env'

const PAYLOAD_PATH = /^\/(admin|api)(\/|$)/i

export function proxy(request: NextRequest): NextResponse {
  const securityHeaders = createSecurityHeaders({
    nonce: btoa(crypto.randomUUID()),
    https: getEnv().https,
    development: process.env.NODE_ENV === 'development',
    inlineStyles: true,
  })
  const response = route(request, securityHeaders)
  for (const [name, value] of securityHeaders) response.headers.set(name, value)
  response.headers.set('X-Robots-Tag', 'noindex')
  return response
}

function route(request: NextRequest, securityHeaders: [string, string][]): NextResponse {
  const { pathname } = request.nextUrl
  const knownHost = isAdminHost(request.headers.get('host'))
  if (knownHost && pathname === '/') {
    return NextResponse.redirect(new URL('/admin', getEnv().adminOrigin), 307)
  }
  if (!knownHost || !PAYLOAD_PATH.test(pathname)) {
    return new NextResponse('Not found', { status: 404 })
  }
  // Next.js reads the nonce from the policy in the request.
  const headers = new Headers(request.headers)
  for (const [name, value] of securityHeaders) if (name === POLICY_HEADER) headers.set(name, value)
  return NextResponse.next({ request: { headers } })
}

export const config = {
  // Everything except built assets, which hold no content.
  matcher: '/((?!_next/static/|_next/image).*)',
}
