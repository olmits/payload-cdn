import type { Metadata } from 'next'
import { getCurrentSiteForLayout } from '@/composition'

/** A title for pages without their own, such as "not found". */
export async function getFallbackMetadata(): Promise<Metadata> {
  const site = await getCurrentSiteForLayout()
  return { title: site?.name ?? '404' }
}
