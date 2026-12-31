# Research: Project Skeleton

**Date**: 2026-12-27

Versions come from the npm registry on this date. "Tested" means tried in a throwaway project with Node
24.24.0, Next.js 16.5.3, Payload 3.97.0, TypeScript 7.1.2, Tailwind CSS 4.3.5 and shadcn 4.24.1. No database was available, so nothing here was
tested against PostgreSQL.

## R1. Runtime and versions

**Decision**: Node.js 24 LTS, TypeScript 7.1, Next.js 16.5, Payload 3.97, pnpm 12, PostgreSQL 18. Exact
versions are pinned by the lockfile, `packageManager` and `.nvmrc`.

**Rationale**:
- The request was for the latest TypeScript and Next.js. Payload 3.97 accepts Next.js 16.4.5 up to 17.
- Payload requires Node 22.23.5+, 24.22.3+ or 26.13.1+. Node 24 is the established LTS line.
- TypeScript 7 no longer ships the older compiler API. Next.js 16.5 runs the compiler's command line by
  default instead. **Tested**: the production build, type check, and Payload's type, import map and migration
  generators all work.

**Alternatives considered**: TypeScript 6 is the fallback if a tool turns out to need the old API. Payload 4
is still in beta. PostgreSQL 19 is the newest major version; 18 was chosen as the more settled one.

## R2. Package boundaries

**Decision**: Enforce boundaries with Biome's `noRestrictedImports`, configured per layer, plus
`noImportCycles`. Package `exports` block deep imports as well. Run `turbo boundaries` without tags, to catch
imports of undeclared packages.

**Rationale**: **Tested**: Biome reported a domain importing another domain and a deep import, and named
both.

**Alternatives considered**:
- Turborepo tag rules. **Tested**: they also apply to indirect dependencies, so an app using a service that
  uses a domain was rejected, although the constitution allows it. The command is also still experimental,
  so it is an extra check and not the main one.
- dependency-cruiser: capable, but a further tool for something Biome already does.

## R3. Rendering and freshness

**Decision**: Render public pages on the server for every request, with no shared cache. Load the site and
page once per request.

**Rationale**: The site depends on the Host header, and a nonce-based script policy needs a fresh value per
response. Changes appear on the next request. Traffic is low at this stage.

**Alternatives considered**: Static pages with revalidation are faster under load, but need cache keys per
site and a weaker script policy. Reconsider when measurements show a need.

## R4. Choosing the site and separating the admin host

**Decision**: In `apps/web`, `proxy.ts` only sets security headers, and pages resolve the site through the
service. In `apps/cms`, `proxy.ts` also returns 404 on any other host, and the Payload layout and API handler
repeat that check. See R14 for the split.

**Rationale**: The proxy can be deployed apart from the application, so it should not hold the site lookup.
Repeating the check protects the admin area if the proxy is bypassed. **Tested**: unknown hosts returned 404,
admin paths on a public host returned 404, and every script tag carried the nonce.

**Alternatives considered**: A site lookup in the proxy would add a query to every request, including assets.

**Verified**: the Payload interface works under the strict script policy, but its menus and text editor need
inline styles. They are allowed in `apps/cms` only. Payload's default Gravatar pictures are switched off, because
they would send a hash of the administrator's email address to another company.

## R5. Tenancy

**Decision**: A `sites` collection and a required `site` relationship on content. No multi-tenant plugin.

**Rationale**: The plugin mainly adds per-user site assignment and a site selector. There is one role that
manages every site, so neither is needed. Visitor isolation is done in the data-access layer in any case.

**Alternatives considered**: `@payloadcms/plugin-multi-tenant`. Reconsider when editors with limited access
are added.

## R6. Addresses and languages

**Decision**: Every page has a language prefix. The bare address answers with a temporary redirect (307) to
the default language. Addresses have no trailing slash: `example.pl/pl`, and `/pl/` redirects to it.

**Rationale**: A temporary redirect can follow a later change of default language. No trailing slash is the
Next.js default and avoids redirecting Payload's API calls. The spec writes `example.pl/pl/` to show the
prefix; both forms lead to the same page.

**Alternatives considered**: Choosing the language from browser settings. It was rejected because the spec
sends the bare address to the default language, and results would vary between visitors and crawlers.

## R7. Interface text

**Decision**: Typed message objects in `shared/i18n`, one per language, checked by the compiler for missing
keys.

**Rationale**: The skeleton has about ten short messages with no plurals or formatting.

**Alternatives considered**: next-intl supports Next.js 16 and is a good candidate once a feature needs
plurals or number formatting.

## R8. Address uniqueness

**Decision**: Validate addresses in a hook for clear messages, and rely on a unique database index as the
final guard.

**Rationale**: Two simultaneous saves could both pass a check in code. **Tested**: Payload generates a unique
index for a unique field inside a list.

## R9. Administrator accounts

**Decision**: Payload's built-in email and password sign-in, with a lock after 5 failures for 10 minutes and
server-side sessions. The first administrator and password resets come from a command-line script. The
first-user and forgotten-password endpoints are blocked.

**Rationale**: Payload provides locking and sessions already. Blocking those two endpoints closes the ways to
gain an account without a password. Payload logs emails to the console when no email service is set up, which
would put reset links in logs.

A locked account opens again after ten minutes. Unlocking by hand is switched off, because Payload offers no hook
to record it in the audit log. A password reset also removes the lock and ends every session of the account.

**Alternatives considered**: An external identity provider would add multi-factor sign-in, but the choice
depends on hosting.

## R10. Audit log

**Decision**: An `audit-log` collection written by hooks within the same database transaction, read-only for
everyone. It records who, what and when, never field values.

**Alternatives considered**: Application logs only. They are easy to lose and depend on hosting.

## R11. Tests against PostgreSQL

**Decision**: Integration tests use real PostgreSQL, from `compose.yaml` locally and a service container in CI.
Each test file gets its own database, so files can run in parallel.

**Alternatives considered**: SQLite or mocks would not exercise the real indexes and transactions.
Testcontainers adds a dependency for what compose already provides.

## R12. Security checks in CI

**Decision**: GitHub Actions running Gitleaks for secrets, Semgrep Community Edition for SAST and
`pnpm audit` at high severity. Dependabot proposes updates. Actions are pinned to commit hashes.

**Rationale**: The repository is on GitHub. Gitleaks and Semgrep CE work whether or not the repository is
private.

**Alternatives considered**: CodeQL is a good option, but on private repositories it needs a paid plan. The
repository's visibility was not checked.

**Verified**: GitHub's documentation lists pnpm 12 as supported by Dependabot, so Renovate isn't needed.

**Install rules**: pnpm also refuses releases less than a day old, releases with weaker proof of origin than
earlier ones, and indirect dependencies from outside the registry. `pino@9.14.0` is the one exemption. Its reason
is in `pnpm-workspace.yaml`.

## R13. Interface components

**Decision**: Tailwind CSS 4 and shadcn/ui for every public component and widget, using shadcn's current
default style, which is built on Base UI. Components are copied into `apps/web/src/components/ui`.

**Rationale**: Requested by the project owner. **Tested**: the production build and TypeScript 7 type check
pass with the button and card components. All scripts still carried the nonce, and the page had no inline
styles, so the strict policy holds. The site stylesheet wasn't referenced by the admin pages.

**Notes for implementation**:
- Generated components import `cn` from a package with the same name. It is published by shadcn and replaced
  `clsx` and `tailwind-merge` in September 2026. It isn't a typing mistake or an impostor package.
- Biome needs `css.parser.tailwindDirectives` turned on, and reports one automatically fixable import warning
  in a generated component. Run `biome check --write` after adding a component.
- Components that position themselves, such as menus and dialogs, were not tested. They may add inline styles
  that the policy blocks, so check each one in a browser when it is first added.
- The `shadcn` package is both the command-line tool and the source of a stylesheet that `globals.css`
  imports, so it stays in the project's dependencies.

**Alternatives considered**: A `packages/shared/ui` package from the start. With one application using it, that
would be speculative, which Principle IV forbids.

## R14. Separate public and CMS applications

**Decision**: `apps/web` and `apps/cms` are separate Next.js applications, deployed as separate instances. They
share one PostgreSQL database. `apps/web` reads it through `createSiteContentReader`, using Payload as a
library, with a database user that can only read the site content tables.

**Rationale**: Decided by the project owner. Public sites and the CMS differ in load and exposure, so each
should scale, be released and fail on its own. **Tested** against PostgreSQL 18: Payload reads content with the
restricted user, which is refused accounts, sessions, draft versions and every write.

**Consequences**:
- `pnpm db:migrate` in the CMS also creates the restricted user and its permissions. New public content must
  be added to `publicTables` in the adapter, or the public application can't read it.
- Both applications must agree on the database structure. Release additive migrations with the CMS first, then
  the public application. Remove columns only after the public application stopped using them.
- `apps/web` doesn't use Payload's Next.js integration, admin interface or secret.

**Alternatives considered**:
- One application for both. This was the first version. It put admin code and full database access behind
  every public request.
- Reading content through the CMS's REST API. It would make public sites depend on the CMS being up, or need
  a cache, and would add a network request to every page.
