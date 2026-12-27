import '../globals.css'
import type { ReactNode } from 'react'
import { SiteShell } from '@/components/widgets/site-shell'
import { getCurrentSiteForLayout } from '@/composition'

export { getFallbackMetadata as generateMetadata } from '../site-metadata'

export default async function BareLayout({ children }: { children: ReactNode }) {
  const site = await getCurrentSiteForLayout()
  return <SiteShell language={site?.defaultLanguage ?? 'en'}>{children}</SiteShell>
}
