import { notFound, redirect } from 'next/navigation'
import { loadDefaultLanguagePath } from '@/composition'

/** The bare address leads to the default language. Temporary, because the default can change. */
export default async function BarePage(): Promise<never> {
  const path = await loadDefaultLanguagePath()
  if (!path) notFound()
  redirect(path)
}
