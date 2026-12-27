# Implementation Plan: Project Skeleton

**Branch**: `001-project-skeleton` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Build the smallest platform that serves several sites from one application. A visitor's address selects
the site, and each site has a start page in its own languages. Administrators manage sites and start
pages on a separate address. Every quality gate in the constitution runs on each proposed change.

One Next.js application hosts both Payload and the public sites. Three packages support it: a service
with the site rules, an adapter that is the only route to CMS content, and shared language data. Pages are
rendered on the server for each request, which keeps changes visible at once and allows a strict script
policy. Decisions and the evidence for them are in [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 7.1 (strict) on Node.js 24 LTS (at least 24.22.3, required by Payload)

**Primary Dependencies**: Next.js 16.5, React 19.3, Payload 3.97 with its Postgres adapter and Lexical rich
text, Zod 4, Tailwind CSS 4 and shadcn/ui for the interface. Tooling: pnpm 12, Turborepo 2.11, Biome 2.6

**Storage**: PostgreSQL 18, for all Payload collections. Schema changes only through committed migrations

**Testing**: Vitest 5 (unit and integration, integration against real PostgreSQL), Playwright 1.66 with
axe-core (end to end and accessibility)

**Target Platform**: Linux server running Node.js; macOS or Linux for development. Hosting is not chosen

**Project Type**: Web application in a monorepo

**Performance Goals**: LCP at most 2.5 s and CLS at most 0.1 in a mobile lab test; saved changes visible on
the next request (the spec allows 1 minute)

**Constraints**: No raw HTML from the CMS; no third-party scripts; no visitor personal data; public pages
reach content only through the content adapter; all public components and widgets use Tailwind CSS and
shadcn/ui

**Scale/Scope**: One real site and one test site, one public page type, five possible languages, a handful
of administrators

## Constitution Check

*GATE: checked before research and again after design. Result: pass, with one documented exception.*

| Principle | Status | How the design meets it |
|---|---|---|
| I. Ship Value First | **Exception** | See Complexity Tracking. |
| II. Tenant Isolation | Pass | `payload-content` is the only code that queries content, and every read takes a site and returns published content only. A lint rule blocks Payload imports in public pages. Isolation has integration and end-to-end tests. |
| III. Calculation Correctness | Not touched | No formulas, money or rates. |
| IV. Modular Monorepo | Pass | One app and three packages, each used by a scenario. No domain package, because there are no business calculations yet. Biome enforces the layer rules. |
| V. Privacy by Default | Pass | No visitor data or analytics. Administrator emails are kept only for sign-in; the legal basis is recorded in the README. |
| VI. Search and Performance | Pass | Server-rendered pages with title, description, canonical and hreflang. Field Core Web Vitals can only be measured after launch; lab limits apply until then. |
| VII. Accessibility and Languages | Pass | Interface text exists in all five languages, because any site may offer any of them. axe runs in every language the sample site offers. shadcn/ui supplies accessible building blocks, but the pages built from them are still tested. |
| VIII. Honest Monetization | Not touched | No affiliate content. |
| IX. Simplicity | Pass | Dependencies are justified below. No runtime AI. |
| X. Security by Design | Pass for local use | See the threat model. Items that depend on hosting block the first public release and are listed below. |
| XI. Consistent Interface | Pass | Public components and widgets use Tailwind CSS and shadcn/ui with shared design tokens. See Interface Components. |

## Threat Model

**Assets**: administrator accounts and sessions; the site list and its addresses; unpublished drafts;
database credentials and the Payload secret; the audit log.

**Entry points**: public pages on any address; the administration interface and its REST API; the Host
header; rich text and link fields; the build and dependency chain; the command-line admin script.

| Abuse case | Mitigation |
|---|---|
| A forged or unknown Host header selects a site or poisons links | Normalize and look up the host in the registered addresses. Unknown hosts return 404. Links use the registered primary address, never the header. `X-Forwarded-Host` is ignored. |
| The administration area is reached on a public address | `proxy.ts` returns 404. The Payload layout and API handler check the host again, so bypassing the proxy is not enough. |
| A stranger claims the first administrator account | Payload offers a "create first user" screen when no user exists. Its endpoint is blocked, and the first administrator is created from the command line. |
| Password guessing | Accounts lock for 10 minutes after 5 failures. Limiting by IP address depends on hosting and is a release blocker. |
| Reset links leak through logs | With no email service, Payload prints emails to the console. The forgotten-password endpoint is blocked, and passwords are reset from the command line. |
| A stolen administrator account redirects or defaces sites | Audit log, short sessions and refusal of reserved addresses. Multi-factor sign-in is a release blocker. |
| Content from another site or a draft leaks | One data-access layer with mandatory site and published filters, plus tests with two sites. |
| Script injection through content | Rich text renders as components, never raw HTML. Links allow only `https`, `http` and `mailto`. The script policy uses a nonce per request. |
| Cross-site requests against the API | `SameSite=Strict` cookies, a CSRF allowlist holding only the admin origin, and no CORS origins. GraphQL is not exposed. |
| A malicious or vulnerable dependency | Committed lockfile, frozen installs, blocked install scripts except an allowlist, a minimum release age, an audit gate and automated updates. |
| Secrets are committed | Secret scanning, ignored `.env` files and an example file without values. |

### Release blockers

These are not part of the skeleton. They must be done before the first public release:

- Multi-factor sign-in or an identity-aware proxy in front of the admin address
- Rate limiting by IP address for sign-in
- TLS, HSTS verification and encryption at rest
- Separate secrets per environment with a documented rotation procedure
- Automated backups with a tested restore
- An incident response procedure, including GDPR breach notification
- An ASVS 5.0 Level 1 review of `apps/web`

## Project Structure

### Documentation (this feature)

```text
specs/001-project-skeleton/
├── plan.md
├── spec.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── http-routes.md
│   ├── package-apis.md
│   └── quality-gates.md
├── checklists/requirements.md
└── tasks.md              # created by /speckit-tasks
```

### Source Code (repository root)

```text
apps/web/
├── src/
│   ├── app/
│   │   ├── (site)/                # public pages: bare address, [lang], errors
│   │   └── (payload)/             # admin interface and REST API, admin host only
│   ├── components/
│   │   ├── ui/                    # shadcn/ui components, added with its command-line tool
│   │   └── widgets/               # page parts built from ui/, e.g. the language switcher
│   ├── composition.ts             # the one place that wires adapter to service
│   ├── env.ts                     # settings schema, checked at startup
│   ├── instrumentation.ts         # runs the settings check when the server starts
│   ├── payload.config.ts
│   ├── migrations/
│   └── proxy.ts                   # host gate and security headers
├── components.json                # shadcn/ui settings
├── scripts/                       # seed and administrator commands
└── tests/
    ├── integration/               # access control and audit log, real PostgreSQL
    └── e2e/                       # Playwright and axe

packages/
├── services/site-content/         # address, language and launch rules; content port
├── adapters/payload-content/      # collections, hooks and the data-access layer
│   └── tests/integration/         # tenant isolation and drafts, real PostgreSQL
└── shared/i18n/                   # five languages and interface text

.github/
├── workflows/ci.yml
└── dependabot.yml

biome.json   compose.yaml   package.json   pnpm-workspace.yaml   tsconfig.base.json   turbo.json
```

**Structure Decision**: One application and three packages. Each package has a current use:

- `services/site-content` holds rules that must be testable without a database, and defines the port that
  the adapter implements.
- `adapters/payload-content` keeps collections, hooks and queries together, so tenant filtering has one
  home.
- `shared/i18n` is used by all the others, so it can't live in any one of them.

There are no `ui`, `config` or `money` packages yet, because nothing needs to share them. The shadcn/ui
components live in `apps/web` while it is the only application. They move to `packages/shared/ui` when a
second application needs them.

## Interface Components

- Every public component and widget MUST be styled with Tailwind CSS and built from shadcn/ui components where
  a suitable one exists. Otherwise it is built with Tailwind CSS and the same design tokens.
- No other component library, CSS-in-JS or CSS modules. Colors, spacing and radius come from the shadcn/ui
  design tokens in `globals.css`, not from one-off values.
- shadcn/ui components are added one at a time with its command-line tool, only when a page uses them. The
  skeleton needs the button, for the language switcher.
- Components in `ui/` contain no site text or business rules. Widgets receive their text through props.
- Only files in `ui/` import the underlying primitives (Base UI). Biome enforces this.
- The Payload administration interface keeps its own styling. Tailwind's stylesheet is loaded only by the
  public layout, so it can't affect the admin interface.

## Dependency Justifications

| Dependency | Why it is needed | Why not something simpler |
|---|---|---|
| Next.js, React, Payload, PostgreSQL | Set by the constitution and the request | None |
| Lexical rich text | Body text with headings, lists and links | Plain text can't hold links or structure |
| Tailwind CSS | Styling for all public components | Requested. Plain CSS would need its own conventions |
| shadcn/ui, with Base UI, `class-variance-authority`, `cn`, `lucide-react` and `tw-animate-css` | Accessible components whose source lives in the repository | Requested. Building accessible menus and dialogs by hand is slow and error-prone |
| Zod | Checks settings and external input | Hand-written checks are longer and easier to get wrong |
| Biome | Formatting, linting and layer rules in one tool | Requested. It also replaces a separate boundary checker |
| Vitest | Runs TypeScript tests across packages | Node's own runner needs more setup for aliases and coverage |
| Playwright, axe-core | Tests addresses, headers and accessibility in a browser | Unit tests can't see them |

There are no third-party scripts in the browser. An internationalization library and the Payload
multi-tenant plugin were considered and left out (see research.md, R7 and R5).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Principle I: the skeleton gives visitors nothing useful yet | The project owner asked for the skeleton with no specific feature. It is kept to one page type and three packages. | Building it together with the first calculator would comply. It was rejected because the owner wants the foundation in place first. The next feature must be usable by visitors. |
