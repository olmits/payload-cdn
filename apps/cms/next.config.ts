import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Keep the development server from writing AGENTS.md into the repository.
  agentRules: false,
  experimental: { agentUpgrade: false },
  transpilePackages: ['@repo/config', '@repo/i18n', '@repo/payload-content', '@repo/site-content'],
}

export default withPayload(nextConfig)
