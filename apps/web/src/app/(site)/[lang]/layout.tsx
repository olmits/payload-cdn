import '../globals.css'
import type { ReactNode } from 'react'
import { SiteShell } from '@/components/widgets/site-shell'
import { getCurrentSiteForLayout, loadStartPage } from '@/composition'

export { getFallbackMetadata as generateMetadata } from '../site-metadata'

type Props = { children: ReactNode; params: Promise<{ lang: string }> }

export default async function LanguageLayout({ children, params }: Props) {
  // A failure is reported by the page. Here it only means that the language is not known.
  const page = await loadStartPage((await params).lang).catch(() => null)
  const language = page?.language ?? (await getCurrentSiteForLayout())?.defaultLanguage ?? 'en'
  return <SiteShell language={language}>{children}</SiteShell>
}
