import { type Language, languages } from '@repo/i18n'
import type { StartPageTranslations } from '@repo/site-content'
import { hasText, type RichTextBody } from './rich-text'

/** A start page read with all languages at once. */
export type StartPageDocument = {
  title?: Partial<Record<Language, string | null>>
  description?: Partial<Record<Language, string | null>>
  body?: Partial<Record<Language, unknown>>
}

/** Keeps only complete languages: those with a title, a description and a body. */
export function toTranslations(page: StartPageDocument): StartPageTranslations<RichTextBody> {
  const translations: StartPageTranslations<RichTextBody> = {}
  for (const language of languages) {
    const title = page.title?.[language]?.trim()
    const description = page.description?.[language]?.trim()
    const body = page.body?.[language]
    if (title && description && hasText(body)) {
      translations[language] = { title, description, body }
    }
  }
  return translations
}
