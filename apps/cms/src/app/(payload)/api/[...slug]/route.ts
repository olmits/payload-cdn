import config from '@payload-config'
import { REST_DELETE, REST_GET, REST_PATCH, REST_POST, REST_PUT } from '@payloadcms/next/routes'
import { isAdminHost } from '@/admin-host'

type Handler = ReturnType<typeof REST_GET>

/**
 * Accounts are created and passwords reset from the command line only. These endpoints would let a
 * stranger claim the first account, or print reset links to the log.
 */
const BLOCKED = new Set(['users/first-register', 'users/forgot-password', 'users/reset-password'])

function isBlocked(url: string): boolean {
  try {
    const parts = decodeURIComponent(new URL(url).pathname).toLowerCase().split('/').filter(Boolean)
    return BLOCKED.has(parts.slice(1).join('/'))
  } catch {
    return true
  }
}

function guard(handler: Handler): Handler {
  return async (request, context) => {
    if (!isAdminHost(request.headers.get('host')) || isBlocked(request.url)) {
      return new Response('Not found', { status: 404 })
    }
    return handler(request, context)
  }
}

export const GET = guard(REST_GET(config))
export const POST = guard(REST_POST(config))
export const PATCH = guard(REST_PATCH(config))
export const PUT = guard(REST_PUT(config))
export const DELETE = guard(REST_DELETE(config))
