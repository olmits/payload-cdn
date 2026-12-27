import { defineConfig, devices } from '@playwright/test'
import { BROKEN_WEB_PORT, CMS_PORT, cmsEnv, WEB_PORT, webEnv } from './tests/e2e/environment'

// Needs a finished `pnpm build`, so the tests see what visitors would get.
const server = (app: 'web' | 'cms', port: number, env: Record<string, string>) => ({
  command: `pnpm --filter @repo/${app} exec next start -p ${port}`,
  env,
  port,
  reuseExistingServer: false,
  timeout: 30_000,
})

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: `http://jdg.localhost:${WEB_PORT}`, actionTimeout: 10_000 },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  webServer: [
    server('web', WEB_PORT, webEnv),
    server('cms', CMS_PORT, cmsEnv),
    // A public application whose database can't be reached.
    server('web', BROKEN_WEB_PORT, {
      ...webEnv,
      DATABASE_URL: 'postgres://user:db-secret@127.0.0.1:1/none',
    }),
  ],
})
