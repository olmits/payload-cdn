# payload-cms Constitution

This constitution governs a multi-tenant content and tools platform maintained by one developer. One
public application serves several independent sites, selected by domain. A separate Payload CMS manages
their content. The first
tenant offers tax calculators for sole proprietors (JDG) in Poland. A separate invoicing application
will follow.

MUST and MUST NOT mark binding rules. SHOULD marks a strong default; a plan that departs from it
states why. MAY marks an allowed option.

## Core Principles

### I. Ship Value First

- Every feature MUST deliver something a visitor can use.
- Platform work MUST NOT start unless a current tenant needs it.
- Features SHOULD be cut into the smallest slice that is useful on its own.

**Rationale**: One developer's time is the scarcest resource. Platform work without a user behind it
delays value and adds code to maintain.

### II. Tenant Isolation

- Every content query MUST go through a shared data-access layer that filters by tenant and
  publication status.
- Pages MUST NOT call the Payload Local API directly.
- Tenant isolation MUST be covered by automated tests.

**Rationale**: All sites share one public application and one CMS database, so a single missing filter can
expose one tenant's content or drafts on another tenant's site. One tested path is easier to keep
correct than a filter repeated in every page.

### III. Calculation Correctness (NON-NEGOTIABLE)

- Formulas MUST be pure, framework-independent TypeScript functions.
- Formulas MUST be written test-first: a failing test exists before the implementation.
- Money MUST NOT use floating-point arithmetic.
- Statutory rates, thresholds and limits MUST live in code, be versioned by effective date and cite an
  official source.
- Every result MUST show the tax year it applies to and a "not tax advice" notice.

**Rationale**: Visitors make financial decisions from these results, and an error is both harmful and
hard to notice. Pure functions with dated, sourced rates can be tested, audited and reproduced for any
past year.

### IV. Modular Monorepo with Clear Boundaries

The repository MUST be a pnpm workspaces and Turborepo monorepo, split by layer and then by business
domain.

| Layer | Responsibility |
|---|---|
| `apps/*` | Delivery only: routing, rendering and wiring. MUST NOT contain business rules. |
| `packages/services/*` | Use cases that orchestrate domains, e.g. `tax-comparison`. Define the interfaces (ports) they need from the outside. |
| `packages/domains/*` | Pure business logic, types and versioned rates, e.g. `tax`, `social-security`. MUST NOT contain I/O, React, Next.js or Payload. |
| `packages/adapters/*` | Implement service ports: Payload content (including the data-access layer of Principle II), analytics. |
| `packages/shared/*` | Technical code only: `ui`, `i18n`, `config`, `money`. |

Only these dependencies are allowed:

| From | May import |
|---|---|
| `apps` | `services`, `adapters`, `shared` |
| `adapters` | `services` (ports only), `domains`, `shared` |
| `services` | `domains`, `shared` |
| `domains` | `shared/money` only |
| `shared` | `shared` only |

- Domains MUST NOT import each other; services combine them.
- Circular dependencies and deep imports are forbidden. Each package MUST expose its public API through
  `exports` in `package.json`.
- Boundaries MUST be enforced by automated lint rules in CI.
- The public sites (`apps/web`) and Payload (`apps/cms`) MUST be separate applications, deployed as separate
  instances on different hosts.
- `apps/web` MUST NOT contain the admin interface or the Payload API. Its database credentials MUST be
  read-only and limited to site content.
- Public sites MUST keep working while the CMS is unavailable.
- Invoicing MUST be a separate application with its own database and credentials. It MAY reuse domains
  and services. It MUST NOT access the CMS database.
- Formulas and financial data MUST NOT be stored in the CMS.
- A package MUST be created only when a current feature needs it. Empty or speculative packages are
  forbidden.

**Rationale**: Keeping business logic free of frameworks lets it be tested quickly and reused by
invoicing. Boundaries checked by a machine hold up without a second reviewer. Public sites and the CMS
differ in load, exposure and risk: apart, each can be scaled, released and secured on its own, and heavy
traffic or a break-in on one does not directly reach the other. Separating invoicing limits what a CMS
compromise can reach.

### V. Privacy by Default

- Calculator inputs MUST stay in the browser and MUST NOT reach analytics or logs.
- Only necessary personal data MUST be collected.
- Each collection of personal data MUST have a documented GDPR legal basis, and consent where required.

**Rationale**: Income and tax details are sensitive. Data that is never collected cannot leak, and
carries no retention or disclosure duties.

### VI. Search and Performance

- Public pages MUST be server-rendered or static.
- Public pages MUST provide metadata, a canonical URL and hreflang annotations.
- Core Web Vitals MUST be in the "good" range at the 75th percentile: LCP at most 2.5 s, INP at most
  200 ms, CLS at most 0.1.
- Doorway pages and near-duplicate pages are forbidden.

**Rationale**: The sites depend on search for visitors. Slow or thin pages lose rankings and trust, and
a search penalty is costly for one person to recover from.

### VII. Accessibility and Languages

- Public pages MUST meet WCAG 2.2 AA.
- Polish, Ukrainian, English, Spanish and German are first-class languages. Each tenant declares which
  of them it offers, and a user-facing feature MUST ship in all of that tenant's languages.
- User-facing strings MUST NOT be hardcoded.

**Rationale**: Tax obligations apply to everyone, including people who use assistive technology or
are not fluent in Polish. Retrofitting either accessibility or translation costs more than
building it in.

### VIII. Honest Monetization

- Affiliate links MUST be labelled as such where they appear.
- Affiliate relationships MUST NOT affect calculation results.
- Affiliate content MUST NOT be presented as a neutral ranking.

**Rationale**: Visitors return to a calculator they trust. Undisclosed commercial influence damages that
trust and can breach consumer protection law.

### IX. Simplicity

- TypeScript strict mode MUST be enabled in every package and application.
- New dependencies, services and abstractions MUST be justified in the plan.
- Features MUST NOT incur AI token costs at runtime.
- Existing platform features SHOULD be preferred over new dependencies.

**Rationale**: One person has to understand, update and pay for everything here. Each addition needs to
earn its ongoing cost.

### X. Security by Design (NON-NEGOTIABLE)

OWASP Top 10 is the baseline threat checklist. OWASP ASVS 5.0 is the verification standard:
`apps/web` and `apps/cms` MUST meet Level 1 and invoicing MUST meet Level 2.

- **Access control**: Access MUST be denied by default. Authorization MUST be enforced on the server for
  every request. Payload Local API calls made on behalf of a user MUST set `overrideAccess: false`.
- **Admin**: The admin interface MUST be served on a dedicated host only, with MFA or an identity-aware
  proxy, login rate limiting and least-privilege roles. Administrator accounts MUST NOT be creatable through
  a public or unauthenticated endpoint.
- **Input and output**: All external input, including the Host header, MUST be validated against a schema
  or allowlist. Unknown hosts MUST return 404. CMS rich text MUST NOT render raw HTML. Server-side
  requests MUST use an allowlist of hosts.
- **Browser**: CSP, HSTS, secure cookies and CSRF protection MUST be in place. Third-party scripts MUST be
  justified in the plan.
- **Secrets**: Secrets MUST NOT be in the repository, client bundles, CMS or logs. Each environment MUST
  use a separate set, and rotation MUST be documented.
- **Supply chain**: The lockfile MUST be committed, CI MUST use frozen installs, and dependency updates
  MUST be automated. Known critical or high vulnerabilities MUST block release unless an exception with
  an expiry date is documented.
- **Data**: Data MUST be encrypted in transit and at rest. KSeF credentials MUST also be encrypted at the
  application level, with keys stored outside the database. Database schema changes MUST go through
  committed migrations. Automatic schema syncing MUST NOT be used on any shared or production database.
- **Logging**: Sign-ins, permission changes and admin actions MUST be recorded. Logs MUST NOT contain
  personal, financial or secret data beyond a user ID.
- **Recovery**: Backups MUST be automated and their restores tested. A short incident response procedure
  MUST exist and MUST cover GDPR breach notification.

**Rationale**: The platform shares one CMS across tenants, and invoicing will hold financial records and
credentials for a government system. There is no security team to catch mistakes later, so safeguards
have to be defaults.

### XI. Consistent Interface

- Public components and widgets MUST be styled with Tailwind CSS and built from shadcn/ui components where a
  suitable one exists.
- Colors, spacing and radius MUST come from shared design tokens.
- Other component libraries, CSS-in-JS and CSS modules are forbidden.
- The Payload admin interface is exempt from this principle.

**Rationale**: One styling approach and one component source keep every site consistent and leave one
developer with less to learn, review and update.

## Quality Gates

Every change MUST pass all of these before merge:

- Type check
- Lint
- Package boundary checks
- Unit tests
- Tenant isolation and access control tests
- Automated accessibility tests of public pages
- Secret scanning
- Static application security testing (SAST)
- Dependency audit
- Production build

**Rationale**: With one maintainer there is no guaranteed second reviewer, so automated checks are the
main protection against regressions.

## Planning Requirements

Every implementation plan MUST include:

- **A constitution check** that covers each principle the feature touches.
- **A brief threat model** that lists assets, entry points, abuse cases and mitigations.
- **Justifications** for new dependencies, services, abstractions and third-party scripts.
- **Documented exceptions**, if any, as described under Governance.

**Rationale**: Design problems are cheapest to fix before code exists.

## Governance

- **Precedence**: This constitution overrides other project practices. Where they conflict, the other
  practice MUST change or the constitution MUST be amended.
- **Amendments**: Every amendment MUST state its rationale, update the version and date below, and note
  any existing work that has to change as a result.
- **Versioning**: The constitution uses semantic versioning. MAJOR removes or incompatibly redefines a
  principle or governance rule. MINOR adds a principle or section, or materially expands guidance. PATCH
  clarifies wording without changing meaning.
- **Exceptions**: Every exception MUST be documented in the plan with the rule it breaks, the reason and
  the simpler compliant option that was rejected. Principles marked NON-NEGOTIABLE allow only the
  exceptions they define themselves; anything else requires an amendment.
- **Compliance review**: Compliance MUST be checked when a plan is written and again before merge.

**Version**: 2.0.1 | **Ratified**: 2026-12-27 | **Last Amended**: 2026-12-27
