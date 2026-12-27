import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const cms = (path: string) => fileURLToPath(new URL(`apps/cms/src/${path}`, import.meta.url))

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['{apps,packages}/**/src/**/*.test.ts', 'scripts/**/*.test.ts'],
        },
      },
      {
        // The path aliases of apps/cms, so its tests can load the real configuration and API.
        resolve: { alias: { '@payload-config': cms('payload.config.ts'), '@': cms('') } },
        test: {
          name: 'integration',
          include: ['{apps,packages}/**/tests/integration/**/*.test.ts'],
          testTimeout: 20_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
})
