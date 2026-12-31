# Contract: HTTP Routes

The public application (`apps/web`) and the CMS (`apps/cms`) are deployed separately. Public and unknown hosts
below are answered by the public application, the admin host by the CMS.

Hosts are compared after normalization: lower case, port removed. `X-Forwarded-Host` is ignored.

## Public site hosts

| Request | Condition | Response |
|---|---|---|
| `GET /` | Default language is available | 307 to `/{defaultLanguage}` |
| `GET /` | No published start page | 404 page in the default language |
| `GET /{lang}` | Page is available in `lang` | 200, start page |
| `GET /{lang}` | Language not offered, incomplete or unknown | 404 page in the default language |
| Any other path, including `/admin` and `/api` | Always | 404 |
| Any page | Content store unavailable | 500, generic page without technical details |

An available language is defined in [data-model.md](../data-model.md).

### Start page content

- `<html lang>` matches the page language.
- `<title>`, meta description and canonical link. The canonical link uses the site's primary address.
- One `hreflang` link per available language, plus `x-default` for the default language.
- `<meta name="robots" content="noindex">` while the site is not launched, and none after launch.
- A language switcher that lists available languages by their own names.

## Unknown hosts

Every request returns 404 with a fixed generic body. It names no site and doesn't differ by path.

## Admin host

| Request | Response |
|---|---|
| `/admin/**` | Payload interface. Visitors who are not signed in get the sign-in page. |
| `/api/**` | Payload REST API. Without a session, collection requests are refused. |
| `/api/users/first-register`, `/api/users/forgot-password`, `/api/users/reset-password` | 404 |
| `/` | 307 to `/admin` |
| Anything else | 404 |
| Any path on another host | 404 |

GraphQL is not exposed on any host. Every response carries `X-Robots-Tag: noindex`.

## Headers on every HTML response

| Header | Value |
|---|---|
| `Content-Security-Policy` | `default-src 'self'`; scripts by nonce with `strict-dynamic`; `style-src 'self'` on public hosts, with inline styles allowed on the admin host; `object-src 'none'`; `base-uri 'none'`; `frame-ancestors 'none'`; `form-action 'self'` |
| `Strict-Transport-Security` | Two years with subdomains, outside local development |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | Camera, microphone and location disabled |

`X-Powered-By` is not sent. Session cookies are `HttpOnly`, `SameSite=Strict` and, outside local
development, `Secure`.
