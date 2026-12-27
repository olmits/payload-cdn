import { getMessages } from '@repo/i18n'
import { MessagePage } from '@/components/widgets/message-page'
import { getCurrentSite } from '@/composition'

/** Uses the site's default language. On an unknown host it says nothing about any site. */
export async function SiteNotFound() {
  const site = await getCurrentSite()
  const language = site?.defaultLanguage ?? 'en'
  return <MessagePage language={language} {...getMessages(language).notFound} />
}
