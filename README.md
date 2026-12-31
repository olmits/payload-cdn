# payload-cms

Several independent websites served by one public application, chosen by domain. Their content is managed in a
separate [Payload](https://payloadcms.com) CMS. The first site will offer tax calculators for sole proprietors (JDG) in
Poland.

## Prerequisites

- Node.js 24 (24.22.3 or later). With nvm, run `nvm install`.
- pnpm 12. With Corepack, run `corepack enable pnpm`, and the right version is used automatically.
- Docker, running
- Ports 3000, 3001 and 5432 free

## Setup

```bash
pnpm install --frozen-lockfile
cp apps/web/.env.example apps/web/.env
cp apps/cms/.env.example apps/cms/.env
```

Set `PAYLOAD_SECRET` in `apps/cms/.env` to the output of `openssl rand -hex 32`. The other values work as they
are. Then:

```bash
docker compose up -d --wait    # PostgreSQL
pnpm db:migrate                # create the tables and the read-only database user
pnpm db:seed                   # add a sample site
pnpm dev                       # both applications
```

Open <http://jdg.localhost:3000>. Current Chrome, Firefox and Edge open `*.localhost` addresses without extra
setup. For other tools, add the address to `/etc/hosts`.

## Administration

Create the first administrator, then sign in at <http://admin.localhost:3001/admin>:

```bash
pnpm admin:create
```

The command asks for an email address and a password of at least 15 characters. If you forget the password, run
`pnpm admin:reset-password`. It also ends all sessions of that account and removes a lock. After five wrong
passwords, an account is locked for ten minutes.

The "create first user" form and password reset links are switched off on purpose, so that a stranger can't claim
the first account. Signed-in administrators can add others under Users.

**Adding a site**

1. Under Sites, create a site with a name, at least one address, its languages and a default language. Enter
   addresses without `https://` or a port, such as `example.pl`. Locally, use an address like `second.localhost`.
2. Under Start Pages, create a page for that site. Choose the language at the top right, and fill in the title,
   description and body. The default language must be complete before you can publish. Other languages appear on
   the site once they are complete.
3. Publish. The site is reachable at once, for example at `http://second.localhost:3000`, but asks search engines
   to ignore it.
4. When the site is ready, turn on Launched.

The audit log lists who signed in or changed something, by user ID. "system" stands for a command.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Runs both applications and reloads on changes |
| `pnpm --filter @repo/web dev` | Runs only the public sites. Use `@repo/cms` for the CMS |
| `pnpm start` | Builds and runs the production version of both |
| `pnpm check` | Runs every check below except the end-to-end tests |
| `pnpm typecheck` | Checks types |
| `pnpm lint`, `pnpm lint:fix` | Checks or fixes formatting and code problems |
| `pnpm boundaries` | Checks the rules for imports between packages |
| `pnpm test:unit` | Runs fast tests without a database |
| `pnpm test:integration` | Runs tests against PostgreSQL. Each file uses its own temporary database |
| `pnpm test:e2e` | Runs browser tests. Needs `pnpm build` first |
| `pnpm audit:check` | Looks for known high and critical vulnerabilities in dependencies |
| `pnpm admin:create` | Creates an administrator |
| `pnpm admin:reset-password` | Sets a new password for an administrator |
| `pnpm db:migrate:create <name>` | Creates a migration after a change to a collection |
| `pnpm generate` | Updates generated Payload files after a change to a collection |

Before the first `pnpm test:e2e`, run `pnpm exec playwright install chromium`.

## Checks on GitHub

Every pull request runs all checks above, plus a search for committed secrets, a code security scan and a check
that generated files are current. Each check is its own job, so a failure names the broken rule. The checks also
run every Monday, because new vulnerabilities appear without a code change. Dependabot proposes updates weekly.

**Blocking a merge** has to be switched on once. In the GitHub repository, open Settings → Rules → Rulesets, create
a branch ruleset for `main`, turn on "Require status checks to pass" and add every CI job. They can be picked after
CI has run once. Until then, a failed check is visible but doesn't prevent merging.

**When the dependency audit fails**, update the package. If no fix exists and the vulnerability doesn't affect
this project, add an exception to `audit-exceptions.json`:

```json
[
  {
    "advisory": "GHSA-xxxx-xxxx-xxxx",
    "reason": "Why it doesn't affect this project",
    "expires": "2027-01-31"
  }
]
```

The check fails again after the expiry date, so the decision gets reviewed.

## Structure

```text
apps/web                          Public sites
apps/cms                          Payload: administration area, API and database migrations
packages/services/site-content    Rules for addresses, languages and start pages
packages/adapters/payload-content Collections, and the only code that reads content for visitors
packages/shared/config            Settings checks and security headers
packages/shared/i18n              Languages and interface text
tests/e2e                         Browser tests with both applications running
```

The two applications are deployed separately and share one database. The public one connects as a user that can
only read site content, so it keeps working while the CMS is down and can't change anything. After adding a
collection with public content, add its tables to `publicTables` in the adapter and run `pnpm db:migrate`.

Release a migration that adds something with the CMS first, then release the public sites. Remove a column only
after the public sites stopped using it.

The full rules are in the
[constitution](.specify/memory/constitution.md).

## Settings

Each application has an `.env.example` that lists and explains its settings. It doesn't start when one is missing or invalid.
It names the setting but never shows its value.

## Personal data

The sites collect no personal data from visitors.

For administrators, the CMS stores an email address, a hashed password and session times. They are used
only for sign-in and to protect accounts. The legal basis is legitimate interest in keeping the administration
area secure (GDPR Article 6(1)(f)). Data is deleted together with the account.
The audit log keeps only the user ID.
