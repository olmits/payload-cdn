import { languageNames, languages } from '@repo/i18n'

/** Payload's language settings. Without fallback, missing text is never replaced. */
export const payloadLanguages = {
  locales: languages.map((code) => ({ code, label: languageNames[code] })),
  defaultLocale: languages[0],
  fallback: false,
}

export const languageOptions = languages.map((value) => ({ value, label: languageNames[value] }))
