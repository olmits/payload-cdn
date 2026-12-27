# Contract: Package APIs

Each package exports only what is listed here, through `exports` in its `package.json`. Signatures show
intent; names may be refined during implementation.

## `@repo/i18n` (shared)

```ts
type Language = 'pl' | 'uk' | 'en' | 'es' | 'de'
const languages: readonly Language[]
const languageNames: Record<Language, string>   // each in its own language
function isLanguage(value: string): value is Language
function getMessages(language: Language): Messages
```

Imports nothing.

## `@repo/site-content` (service)

```ts
type Site = {
  id: string
  name: string
  addresses: readonly [string, ...string[]]   // first is primary
  languages: readonly Language[]
  defaultLanguage: Language
  launched: boolean
}

type StartPage<Body> = { title: string; description: string; body: Body }

// Port, implemented by the adapter
interface SiteContentPort<Body> {
  findSiteByAddress(address: string): Promise<Site | null>
  // Published content of this site only, with complete languages only
  findPublishedStartPage(siteId: string): Promise<Partial<Record<Language, StartPage<Body>>> | null>
}

function normalizeAddress(hostHeader: string): string | null
function validateAddress(input: string, adminHost: string): AddressResult

function resolveSite<Body>(port: SiteContentPort<Body>, hostHeader: string): Promise<Site | null>
function getStartPage<Body>(port: SiteContentPort<Body>, site: Site, language: string):
  Promise<{ page: StartPage<Body>; language: Language; availableLanguages: Language[] } | null>
function getDefaultLanguagePath<Body>(port: SiteContentPort<Body>, site: Site): Promise<string | null>
```

Imports `@repo/i18n` only. `Body` is generic so that the service never depends on Payload's rich text type.

## `@repo/payload-content` (adapter)

```ts
function createCollections(options: { adminHost: string }): CollectionConfig[]
function createSiteContentAdapter(payload: Payload): SiteContentPort<RichTextBody>
type RichTextBody
```

Imports `@repo/site-content`, `@repo/i18n` and Payload.

**Guarantees**, each covered by an integration test:

1. No method returns a start page without being given a site.
2. Drafts are never returned, including when a published page has a newer draft.
3. Results contain only the fields in the types above.

This is the only place that reads content without a signed-in user. It may bypass Payload's access rules,
because it applies the site and published filters itself.

## `apps/web`

- `composition.ts` is the only file outside `(payload)`, `payload.config.ts` and `scripts/` that may import
  Payload. A lint rule enforces this.
- Only `components/ui/` may import Base UI. Pages and widgets use the shadcn/ui components instead.
- Pages call the service through `composition.ts`.

## Layer rules in Biome

| Layer | Blocked imports |
|---|---|
| `packages/shared/**` | Every `@repo/*` package that isn't shared; Next.js and Payload |
| `packages/services/**` | Adapters; Next.js, React and Payload |
| `packages/adapters/**` | Other adapters; Next.js |
| `apps/**` | Domains, once they exist |
| Everywhere | Deep imports (`@repo/*/**`) and import cycles |

Rules for `packages/domains/**` are added together with the first domain package.
