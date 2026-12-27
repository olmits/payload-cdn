import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Keep the development server from writing AGENTS.md into the repository.
  agentRules: false,
  experimental: { agentUpgrade: false },
  transpilePackages: ['@repo/config', '@repo/i18n', '@repo/payload-content', '@repo/site-content'],
  // Always send metadata in <head>, not only to known crawlers.
  htmlLimitedBots: /.*/,
}

export default nextConfig
