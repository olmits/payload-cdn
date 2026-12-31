---

description: "Task list for the project skeleton"
---

# Tasks: Project Skeleton

**Input**: [Design documents](./)

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Included, because FR-019 and FR-020 require them. Write each test before the code it covers and see it
fail first.

**Organization**: Tasks are grouped by user story, so each story can be built and checked on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: The user story the task belongs to
- `Entity.field` refers to a field defined in [data-model.md](./data-model.md), which holds its rules

## Phase 1: Setup

**Purpose**: An empty but working monorepo

**Before starting**: install Node 24 (24.22.3 or later) and pnpm 12, and start Docker.

- [X] T001 Create the workspace root: `package.json` (private, `packageManager`, `engines`), `pnpm-workspace.yaml` (`apps/*`, `packages/*/*`, blocked install scripts except an allowlist, minimum release age), `.nvmrc`, `.gitignore` (including `.env`)
- [X] T002 [P] Create `tsconfig.base.json` with strict mode and the settings shared by all packages
- [X] T003 [P] Create `turbo.json` with `dev`, `typecheck` and `build` tasks, without boundary tags (research.md R2). Tests run from the root `vitest.config.ts`
- [X] T004 [P] Create `compose.yaml` with PostgreSQL 18, a health check and a named volume
- [X] T005 Create `biome.json` with formatting, recommended React and Next.js rules, Tailwind directive parsing, `noImportCycles` and the layer rules from contracts/package-apis.md
- [X] T006 Add root scripts `typecheck`, `lint`, `boundaries`, `test:unit`, `test:integration`, `test:e2e`, `build` and `check` to `package.json`, as defined in contracts/quality-gates.md

---

## Phase 2: Foundational

**Purpose**: The application shell and shared code that every story needs

**⚠️ CRITICAL**: No user story can start until this phase is complete

- [X] T007 [P] Create `packages/shared/i18n` (`package.json` with `exports`, `tsconfig.json`, `src/index.ts`) with the language list, names in their own language and `isLanguage`, per contracts/package-apis.md
- [X] T008 Add typed interface text for all five languages in `packages/shared/i18n/src/messages/{pl,uk,en,es,de}.ts`, covering the language switcher, "not found" and the generic error page
- [X] T009 Create the `packages/services/site-content` package shell (`package.json` with `exports`, `tsconfig.json`) with the `Site`, `StartPage` and `SiteContentPort` types in `src/types.ts`
- [X] T010 Create the `packages/adapters/payload-content` package shell (`package.json` with `exports`, `tsconfig.json`, `src/index.ts`) with its Payload dependencies
- [X] T011 Create the Next.js application in `apps/web` (`package.json`, `tsconfig.json`, `next.config.ts`) with `withPayload`, no `X-Powered-By` header and metadata always placed in the page head
- [X] T012 [P] Write failing unit tests for missing and invalid settings, and for errors that never show a value, in `apps/web/src/env.test.ts`
- [X] T013 Implement the settings schema in `apps/web/src/env.ts` (database URL, Payload secret, admin origin, public scheme and port), run it at startup from `apps/web/src/instrumentation.ts`, and list every setting without real values in `.env.example`
- [X] T014 Set up Tailwind CSS and shadcn/ui in `apps/web` (`components.json`, `postcss.config.mjs`, `src/app/(site)/globals.css` with design tokens, `src/lib/utils.ts`) and add only the button in `src/components/ui/button.tsx`
- [X] T015 [P] Configure Vitest with separate unit and integration projects in `vitest.config.ts`
- [X] T016 [P] Configure Playwright in `playwright.config.ts` to test a production build on `*.localhost` addresses

**Checkpoint**: `pnpm typecheck`, `pnpm lint` and `pnpm boundaries` pass

---

## Phase 3: User Story 1 - Run the platform from a clean checkout (Priority: P1) 🎯 MVP

**Goal**: A new checkout shows the sample site's start page in Polish and Ukrainian

**Independent Test**: Follow the README on a clean checkout, then complete the Story 1 steps in quickstart.md

### Tests for User Story 1

- [X] T017 [P] [US1] Write failing unit tests for `normalizeAddress` (letter case, port, international names, malformed input) in `packages/services/site-content/src/address.test.ts`
- [X] T018 [P] [US1] Write failing unit tests for `resolveSite`, `getStartPage` and `getDefaultLanguagePath` against an in-memory port, including missing translations and languages the site doesn't offer, in `packages/services/site-content/src/site-content.test.ts`
- [X] T019 [P] [US1] Write failing integration tests with two sites for the three guarantees in contracts/package-apis.md, in `packages/adapters/payload-content/tests/integration/isolation.test.ts`, with a helper that gives each file its own database in `tests/integration/database.ts`
- [X] T020 [P] [US1] Write failing end-to-end tests for the public and unknown host tables in contracts/http-routes.md, including status codes, headers, canonical and hreflang links, in `apps/web/tests/e2e/public-site.spec.ts`
- [X] T021 [P] [US1] Write failing accessibility tests with axe for the start page and "not found" page in each sample language in `apps/web/tests/e2e/accessibility.spec.ts`

### Implementation for User Story 1

- [X] T022 [US1] Implement `normalizeAddress` in `packages/services/site-content/src/address.ts`
- [X] T023 [US1] Implement `resolveSite`, `getStartPage` and `getDefaultLanguagePath` in `packages/services/site-content/src/site-content.ts` and export them from `src/index.ts`
- [X] T024 [P] [US1] Create the `sites` collection in `packages/adapters/payload-content/src/collections/sites.ts` with the field rules in data-model.md for `Site.name`, `Site.addresses` (normalized on save, unique index), `Site.languages`, `Site.defaultLanguage` and `Site.launched`; deny anonymous access and all deletion
- [X] T025 [P] [US1] Create the `start-pages` collection with drafts in `packages/adapters/payload-content/src/collections/start-pages.ts` with the field rules in data-model.md for `Start page.site`, `Start page.title`, `Start page.description` and `Start page.body` (including the allowed rich text features and link types); deny anonymous access
- [X] T026 [P] [US1] Create the `users` collection in `packages/adapters/payload-content/src/collections/users.ts` with the rules in data-model.md for `Administrator.email`, `Administrator.password` and `Administrator.sessions, failed attempts, lock time`; signed-in users only, with `SameSite=Strict` cookies that are `Secure` outside local development
- [X] T027 [US1] Export `createCollections` and implement `createSiteContentAdapter`, with site and published filters and complete languages only, in `packages/adapters/payload-content/src/site-content-adapter.ts`
- [X] T028 [US1] Create `apps/web/src/payload.config.ts` with the collections, Postgres adapter (schema syncing off), five languages without fallback, a CSRF allowlist of the admin origin, no CORS origins and GraphQL turned off
- [X] T029 [US1] Generate Payload types and the first migration in `apps/web/src/migrations/`, and add `db:migrate` and `generate` scripts to `package.json`
- [X] T030 [US1] Wire the adapter to the service, loading site and page once per request, in `apps/web/src/composition.ts`
- [X] T031 [US1] Implement the host gate and all headers from contracts/http-routes.md, with a new script nonce per request, in `apps/web/src/proxy.ts`
- [X] T032 [US1] Add the Payload interface and API under `apps/web/src/app/(payload)/`, repeating the admin host check in the layout and API handler and blocking the first-user, forgotten-password and reset-password endpoints
- [X] T033 [P] [US1] Build the language switcher from the shadcn/ui button, as plain links that work without JavaScript and take their text from props, in `apps/web/src/components/widgets/language-switcher.tsx`
- [X] T034 [P] [US1] Build the rich text widget that renders content as components, never raw HTML, in `apps/web/src/components/widgets/rich-text.tsx`
- [X] T035 [US1] Build the public pages: bare address redirect in `apps/web/src/app/(site)/(bare)/`, and layout, metadata and start page in `apps/web/src/app/(site)/[lang]/`
- [X] T036 [US1] Build the "not found" page in the site's default language, a fixed page for unknown hosts and the generic error page in `not-found.tsx` and `error.tsx` under `apps/web/src/app/(site)/(bare)/` and `[lang]/`
- [X] T037 [US1] Write a repeatable seed command that creates the sample JDG site with a published start page in Polish and Ukrainian in `apps/web/scripts/seed.ts`, run by `pnpm db:seed`
- [X] T038 [US1] Write the setup, commands, settings and administrator data (GDPR legal basis) sections of `README.md`

**Checkpoint**: The Story 1 steps in quickstart.md pass, and so do T017-T021

---

## Phase 3b: Separate the public sites and the CMS

**Purpose**: Constitution 2.0.0 and FR-027. Tasks T001-T038 were completed before the split, so their
`apps/web` paths for Payload files, scripts and tests now point to the places named here.

- [X] T067 Move Payload, its migrations and scripts to `apps/cms`, with its own settings in `apps/cms/.env.example`
- [X] T068 Move shared settings checks and security headers, with their tests, to `packages/shared/config`
- [X] T069 Add `createSiteContentReader` in `packages/adapters/payload-content/src/site-content-reader.ts` and use it in `apps/web/src/composition.ts`
- [X] T070 Create the read-only database user in `apps/cms/scripts/grant-reader.ts`, run by `pnpm db:migrate`
- [X] T071 Run both applications in the browser tests in `tests/e2e/`, and prove the user's limits in `tests/e2e/database-access.spec.ts`
- [X] T072 Block Payload imports in `apps/web` in `biome.json`, and update `README.md` and the design documents

**Checkpoint**: Public pages work without the CMS, and the public database user can't read accounts or write

---

## Phase 4: User Story 2 - Get told when a change breaks a rule (Priority: P2)

**Goal**: Every quality gate runs on each proposed change and names the rule that was broken

**Independent Test**: Propose one compliant change and one failing change per gate in contracts/quality-gates.md

- [X] T039 [US2] Create `.github/workflows/ci.yml` with read-only permissions, actions pinned to commit hashes, frozen installs, and separate parallel jobs for type check, lint, boundaries, unit tests and build
- [X] T040 [US2] Add integration and end-to-end jobs with a PostgreSQL 18 service container to `.github/workflows/ci.yml`
- [X] T041 [US2] Add Gitleaks and Semgrep jobs to `.github/workflows/ci.yml`, with a rule against `dangerouslySetInnerHTML` in `.semgrep.yml`
- [X] T042 [P] [US2] Write failing tests for expired, valid and incomplete audit exceptions in `scripts/check-audit.test.ts`
- [X] T043 [US2] Implement the dependency audit with dated exceptions in `scripts/check-audit.ts` and `audit-exceptions.json`, and add its job to `.github/workflows/ci.yml`
- [X] T044 [US2] Add a job that regenerates Payload types and the import map and fails on any difference to `.github/workflows/ci.yml`
- [X] T045 [P] [US2] Configure weekly npm and GitHub Actions updates in `.github/dependabot.yml`, and confirm that it supports pnpm 12; use Renovate if it doesn't (research.md R12)
- [ ] T046 [US2] Prove each gate with the failing changes in contracts/quality-gates.md on throwaway branches, and record the results in `specs/001-project-skeleton/gate-results.md`
- [X] T047 [US2] Document `pnpm check`, audit exceptions and the GitHub branch protection step in `README.md`

**Checkpoint**: A compliant change passes every job, and each failing change fails the matching job

---

## Phase 5: User Story 3 - Manage sites and their start pages (Priority: P3)

**Goal**: An administrator adds a site, publishes its start page and marks it as launched, without a release

**Independent Test**: Complete the Story 3 steps in quickstart.md

### Tests for User Story 3

- [X] T048 [P] [US3] Write failing unit tests for `validateAddress` (malformed, scheme, path, port, IP address, admin host) in `packages/services/site-content/src/validate-address.test.ts`
- [X] T049 [P] [US3] Write failing integration tests for refused addresses, two simultaneous saves of the same address, the default language rules, and the fixed site of a start page in `packages/adapters/payload-content/tests/integration/rules.test.ts`
- [X] T050 [P] [US3] Write failing integration tests showing that anonymous requests are refused on every collection, blocked endpoints return 404, and accounts lock after repeated failures in `apps/cms/tests/integration/access.test.ts`
- [X] T051 [P] [US3] Write failing integration tests showing that each action creates one audit record, that it holds no email address or field values, and that records can't be changed in `apps/cms/tests/integration/audit-log.test.ts`
- [X] T052 [P] [US3] Write failing end-to-end tests for signing in, saving a draft, publishing, adding a site, launching it and the site staying up while the CMS is stopped in `tests/e2e/admin.spec.ts`

### Implementation for User Story 3

- [X] T053 [US3] Implement `validateAddress` in `packages/services/site-content/src/address.ts`
- [X] T054 [US3] Add clear messages for refused addresses, and the default language rule for sites with a published page, in `packages/adapters/payload-content/src/hooks/validate-site.ts`, enforcing `Site.addresses` and `Site.defaultLanguage` in data-model.md
- [X] T055 [US3] Require a complete default language when publishing, and refuse a changed site, in `packages/adapters/payload-content/src/hooks/validate-start-page.ts`, enforcing `Start page.site` in data-model.md
- [X] T056 [US3] Create the read-only `audit-log` collection in `packages/adapters/payload-content/src/collections/audit-log.ts` with the rules in data-model.md for `Audit record.actorId`, `Audit record.action`, `Audit record.collection`, `Audit record.documentId` and `Audit record.createdAt`
- [X] T057 [US3] Write audit records for sign-ins, sign-outs and changes, in the same transaction as the change, in `packages/adapters/payload-content/src/hooks/audit.ts`, and attach the hooks to the `sites`, `start-pages` and `users` collections
- [X] T058 [US3] Generate the migration for the audit log in `apps/cms/src/migrations/`
- [X] T059 [US3] Write a command that creates an administrator or resets a password, reading the password from a hidden prompt, in `apps/cms/scripts/admin.ts`, run by `pnpm admin:create` and `pnpm admin:reset-password`
- [X] T060 [US3] Check the admin interface in a browser under the script policy, and allow inline styles in `apps/cms/src/proxy.ts` only if it needs them, keeping the public policy strict (research.md R4)
- [X] T061 [US3] Emit `noindex` from `Site.launched` (data-model.md) in the page metadata in `apps/web/src/app/(site)/[lang]/`, and cover both states in `tests/e2e/public-site.spec.ts`
- [X] T062 [US3] Document administrator commands and adding a site in `README.md`

**Checkpoint**: The Story 3 steps in quickstart.md pass, and so do T048-T052

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T063 Measure the start page with Lighthouse on a production build against SC-005, and record the result in `specs/001-project-skeleton/validation.md`
- [ ] T064 Do the manual keyboard check in both sample languages for SC-004, and record the result in `specs/001-project-skeleton/validation.md`
- [ ] T065 Remove every package, dependency, file and component that no scenario uses (SC-007), starting from `pnpm-workspace.yaml` and each `package.json`
- [ ] T066 Run all of quickstart.md from a clean checkout, time the setup for SC-001, and record the results in `specs/001-project-skeleton/validation.md`

---

## Dependencies & Execution Order

### Phase Dependencies

```text
Setup → Foundational → US1 ─┬→ US2 ─┬→ Polish
                            └→ US3 ─┘
```

- **US1** needs only the foundation.
- **US2** needs US1, because its integration, end-to-end and build jobs need something to check. T039, T042 and
  T045 can start after the foundation.
- **US3** needs US1's collections, pages and proxy. It doesn't need US2.

### Within Each Story

- Tests come first and must fail before the code is written.
- US1: T022 → T023 → T027; T024-T026 → T027 → T028 → T029 → T030 → T035 → T036. T031 comes before T032.
- US2: tasks that edit `ci.yml` (T039, T040, T041, T043, T044) run in order. T046 comes after all of them.
- US3: T053 → T054; T056 → T057 → T058. T052 passes only after T059.

### Safety rule

Until T031 and T032 are done, run the application only on your own machine. Before that, the admin area is not
limited to its own address and the first-user screen is open.

## Parallel Opportunities

- **Setup**: T002, T003, T004
- **Foundational**: T007, T012, T015, T016
- **US1 tests**: T017-T021. **US1 code**: T024-T026, then T033 and T034
- **US2**: T042 and T045
- **US3 tests**: T048-T052

### Example: User Story 1

```text
Together: T017 address tests, T018 service tests, T019 isolation tests, T020 page tests, T021 accessibility tests
Then:     T024 sites, T025 start pages, T026 users
```

## Implementation Strategy

1. **MVP**: complete Setup, Foundational and User Story 1. Stop and run the Story 1 steps in quickstart.md.
2. **User Story 2 next**: checks are cheapest to add while there is little code, and they then protect Story 3.
3. **User Story 3**: complete the administration area.
4. **Polish**: measure, clean up and run the full quickstart.

Commit after each task or small group of related tasks, and stop at each checkpoint to check the story on its own.
