export const languages = ['pl', 'uk', 'en', 'es', 'de'] as const

export type Language = (typeof languages)[number]

/** Each name is written in its own language, so visitors can recognize it. */
export const languageNames: Record<Language, string> = {
  pl: 'Polski',
  uk: 'Українська',
  en: 'English',
  es: 'Español',
  de: 'Deutsch',
}

export function isLanguage(value: string): value is Language {
  return (languages as readonly string[]).includes(value)
}
