# Quickstart: Validate the Skeleton

These steps prove that the skeleton meets the [spec](./spec.md). The commands exist once the feature is
implemented.

## Prerequisites

- Node.js 24 (24.22.3 or later)
- pnpm 12
- Docker, running, for PostgreSQL
- Ports 3000, 3001 and 5432 free

`*.localhost` addresses open on your own machine in current Chrome, Firefox and Edge without extra setup. For
other tools, add them to `/etc/hosts`.

## Setup

```bash
pnpm install --frozen-lockfile
cp apps/web/.env.example apps/web/.env
cp apps/cms/.env.example apps/cms/.env    # then set PAYLOAD_SECRET
docker compose up -d --wait
pnpm db:migrate
pnpm db:seed                      # sample site with a published start page
pnpm admin:create                 # asks for an email and password
pnpm dev                          # both applications
```

## Story 1: run the platform

| Step | Expected |
|---|---|
| Open `http://jdg.localhost:3000` | Redirects to `/pl` and shows the Polish start page |
| Switch to Ukrainian | `/uk`, with all text in Ukrainian |
| Open `http://jdg.localhost:3000/de` | "Not found" page in Polish |
| `curl -i -H 'Host: unknown.example' http://127.0.0.1:3000/` | 404 that names no site |
| Remove a required setting and restart | The platform stops and names the setting, not its value |

For SC-001, time the setup on a clean checkout. The limit is 15 minutes.

## Story 2: quality gates

1. Run `pnpm check` and `pnpm test:e2e`. All pass.
2. Propose a compliant change. Every CI job passes.
3. On throwaway branches, make each failing change listed in
   [quality-gates.md](./contracts/quality-gates.md). The matching job fails each time. Use an invented key for
   the secret scan, and delete the branches afterwards.

## Story 3: manage sites

Create an account with `pnpm admin:create`, then sign in at `http://admin.localhost:3001/admin`.

| Step | Expected |
|---|---|
| Change the Polish title and publish | Visible on the next page load |
| Change it again and save as a draft | Visitors still see the published title |
| Add a site at `second.localhost` with English only, and publish its start page | `http://second.localhost:3000` redirects to `/en` without a restart |
| View the source of the new page | Contains `noindex` |
| Mark the site as launched and reload | `noindex` is gone |
| Give `jdg.localhost` to the second site | Refused with a clear message |
| Give `admin.localhost` to the second site | Refused with a clear message |
| Open `http://jdg.localhost:3000/admin` | 404 |
| Open `http://admin.localhost:3001/api/start-pages` in a private window | Refused |
| Stop only the CMS and reload `http://jdg.localhost:3000` | The site still works |
| Enter a wrong password five times | The account is locked for 10 minutes |
| Open the audit log | Your actions are listed by user ID, with no email address |

## Accessibility and performance

- `pnpm test:e2e` runs axe on the start page in each language of the sample site.
- Use the page with only the keyboard: the language switcher is reachable, and focus is always visible.
- Against a production build, run
  `pnpm dlx lighthouse http://jdg.localhost:3000/pl --only-categories=performance`. LCP is at most 2.5 s and
  CLS at most 0.1.

## Clean up

`docker compose down` stops the database and keeps its data. Adding `--volumes` deletes the data.
