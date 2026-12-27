# Data Model: Project Skeleton

All entities are Payload collections stored in PostgreSQL. Access is denied by default: anonymous users have
no direct access to any collection. Public pages read through the data-access layer, which returns only the
fields listed in [package-apis.md](./contracts/package-apis.md).

## Language

A fixed list in `shared/i18n`, not a collection: `pl`, `uk`, `en`, `es`, `de`. Payload localization uses the
same list with fallback turned off, so missing text is never replaced by another language.

## Site (`sites`)

| Field | Type | Rules |
|---|---|---|
| `name` | text | Required. Shown in page titles. |
| `addresses` | list of host names | At least one. The first is the primary address, used in canonical links. |
| `languages` | several of Language | At least one. |
| `defaultLanguage` | one Language | Required. Must be in `languages`. |
| `launched` | yes/no | Required. `false` by default. |

**Address rules** (FR-025). An address is stored in lower case, with international names converted
to their ASCII form. It is refused when it:

- is not a valid host name, or contains a scheme, path or port
- is an IP address
- equals the admin host
- is already used by this or another site (checked in a hook, guaranteed by a unique index)

**Default language rule**: if the site has a published start page, the new default language must be complete
on that page. Otherwise the bare address would redirect to a missing page.

**Status changes**: `launched` can change in either direction at any time. It affects only what search
engines are told.

**Deletion**: not allowed in this version. The spec covers adding and changing sites only.

## Start page (`start-pages`)

| Field | Type | Rules |
|---|---|---|
| `site` | link to Site | Required and unique: one start page per site. Can't change after creation. |
| `title` | text, per language | Up to 70 characters. |
| `description` | text, per language | Up to 160 characters. |
| `body` | rich text, per language | Paragraphs, headings 2 and 3, bold, italic, lists and links. No raw HTML. |

Links in `body` allow `https`, `http` and `mailto` only.

**States**

```text
draft ──publish──> published ──save draft──> published, with a newer draft
                       │                               │
                       └─────────unpublish─────────────┴──> draft
```

- Visitors always get the latest published version, never a newer draft.
- Publishing requires the site's default language to be complete.

**Language availability**: a language is *complete* when title, description and body are all filled in. A page
is *available* in a language when the site offers that language and it is complete in the published version.
Only available languages appear in the language switcher and hreflang links. Others return "not found".

Removing a language from a site hides its pages but keeps the text.

## Administrator (`users`)

| Field | Type | Rules |
|---|---|---|
| `email` | email | Required and unique. Used only for sign-in. |
| password | managed by Payload | Stored hashed. At least 15 characters. |
| sessions, failed attempts, lock time | managed by Payload | Lock for 10 minutes after 5 failures. |

There is one role, so no role field is stored. Any signed-in user is an administrator (FR-015).

## Audit record (`audit-log`)

| Field | Type | Rules |
|---|---|---|
| `actorId` | text | User ID, or `system` for command-line scripts. Not a link, so records outlive the account. |
| `action` | one of `sign-in`, `sign-out`, `create`, `update`, `publish`, `unpublish`, `delete` | Required. |
| `collection` | text | The collection affected. |
| `documentId` | text | The document affected. |
| `createdAt` | time | Set automatically. |

- Written only by hooks, in the same transaction as the change.
- Saving a start page as published is always recorded as `publish`, including when it is created that way.
  Saving a draft is `create` or `update`.
- Administrators can read it. Nobody can create, change or delete records through the interface or API.
- Never holds email addresses, field values or IP addresses.

## Relationships

```text
Site 1 ──── 0..1 Start page
Administrator 1 ···· * Audit record   (by ID only)
```
