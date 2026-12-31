import { getMessages, languageNames } from '@repo/i18n'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LanguageSwitcher } from '@/components/widgets/language-switcher'
import { RichText } from '@/components/widgets/rich-text'
import { loadStartPage } from '@/composition'
import { siteUrl } from '@/site-url'

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await loadStartPage((await params).lang)
  if (!result) return {}
  const { site, page, language, availableLanguages } = result
  const alternates: Record<string, string> = {}
  for (const code of availableLanguages) alternates[code] = siteUrl(site, `/${code}`)
  const fallback = alternates[site.defaultLanguage]
  if (fallback) alternates['x-default'] = fallback
  return {
    title: `${page.title} | ${site.name}`,
    description: page.description,
    ...(!site.launched && { robots: { index: false } }),
    alternates: { canonical: siteUrl(site, `/${language}`), languages: alternates },
  }
}

export default async function StartPage({ params }: Props) {
  const result = await loadStartPage((await params).lang)
  if (!result) notFound()
  const { page, language, availableLanguages } = result
  return (
    <>
      <header>
        <LanguageSwitcher
          label={getMessages(language).languageSwitcher.label}
          current={language}
          languages={availableLanguages.map((code) => ({
            code,
            name: languageNames[code],
            href: `/${code}`,
          }))}
        />
      </header>
      <main className="flex flex-col gap-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{page.title}</h1>
        <p className="text-lg text-muted-foreground">{page.description}</p>
        <RichText body={page.body} />
      </main>
    </>
  )
}
