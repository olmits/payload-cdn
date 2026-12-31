# Gate Results

Each gate was given a change that breaks its rule (see [contracts/quality-gates.md](contracts/quality-gates.md)).

## Local run, 2026-12-27

Every command ran as in CI: in a clean copy without `.env` files, one copy per change. The unchanged copy passed
every gate.

| Gate | Change | Result | Reported |
|---|---|---|---|
| Type check | A string assigned to a number | Failed | TS2322 in `address.ts` |
| Lint and formatting | An unused function | Failed | `neverUsed is unused` |
| Package boundaries | The service imports the adapter | Failed | "Services may import only domains and shared packages" |
| Unit tests | Addresses keep their port | Failed | 4 tests |
| Isolation and access control | No site filter in the adapter | Failed | 5 tests |
| End to end and accessibility | No `lang` attribute | Failed | axe rule `html-has-lang` |
| Production build | Import of a missing module | Failed | "Can't resolve './does-not-exist'" |
| Generated files | A new field without `pnpm generate` | Failed | The missing lines in `payload-types.ts` |
| Dependency audit | `lodash` 4.17.11 | Failed | 3 advisories |
| Dependency audit | An exception that expired | Failed | The advisory and its date |
| Secret scanning | A private key | Failed | Rule `private-key`, value hidden |
| SAST | `dangerouslySetInnerHTML` with content | Failed | Rule `no-raw-html` |

## GitHub run

Not done yet. It needs a push, which the repository owner does (task T046). It must show that a compliant change
passes every job, and that a failing change is marked with the matching job.
