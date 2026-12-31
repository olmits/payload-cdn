# Contract: Quality Gates

Every gate is a command that exits with a non-zero code on failure, and a separate CI job, so a failure names
its gate. Independent jobs run in parallel.

| Gate | Command | A change that must fail |
|---|---|---|
| Type check | `pnpm typecheck` | Assign a string to a number |
| Lint and formatting | `pnpm lint` | An unused variable |
| Package boundaries | `pnpm boundaries` | Import the adapter from the service |
| Unit tests | `pnpm test:unit` | Accept an address that contains a port |
| Isolation and access control | `pnpm test:integration` | Remove the site filter from the adapter |
| End to end and accessibility | `pnpm test:e2e` | Remove the `lang` attribute |
| Production build | `pnpm build` | Import a module that doesn't exist |
| Secret scanning | CI job (Gitleaks) | Commit a fake private key |
| SAST | CI job (Semgrep) | Use `dangerouslySetInnerHTML` with content |
| Generated files | `pnpm generate`, then no difference in Git | Add a field to a collection without `pnpm generate` |
| Dependency audit | `pnpm audit:check` | Add a package version with a known high vulnerability |

`pnpm check` runs every gate that has a local command except the end-to-end tests, which have their own
command because they need a running application.

## Rules

- CI installs with a frozen lockfile and the Node and pnpm versions pinned in the repository.
- Jobs get read-only repository permissions and no production secrets.
- An audit exception names the advisory, the reason and an expiry date. CI fails once the date has passed.
- Generated files (Payload types, import map) must match the source. CI regenerates and compares them.

Blocking a merge when a gate fails needs a branch protection rule on GitHub, which the repository owner sets
once. Until then, CI marks the change as failed but doesn't prevent merging.
