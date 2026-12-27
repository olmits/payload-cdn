'use client'

import { getMessages, isLanguage } from '@repo/i18n'
import { useParams } from 'next/navigation'
import { buttonVariants } from '@/components/ui/button'
import { MessagePage } from './message-page'

/**
 * Shown when a page fails, for example because the database is unavailable. The site may be unknown
 * at that point, so the language comes from the address. Details are logged on the server only.
 */
export function ErrorPage() {
  const { lang } = useParams<{ lang?: string }>()
  const language = lang && isLanguage(lang) ? lang : 'en'
  const { title, description, retry } = getMessages(language).error
  return (
    <>
      <MessagePage language={language} title={title} description={description} />
      <a href={`/${lang ?? ''}`} className={buttonVariants({ className: 'self-start' })}>
        {retry}
      </a>
    </>
  )
}
