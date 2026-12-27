import type { Language } from './languages'
import { de } from './messages/de'
import { en } from './messages/en'
import { es } from './messages/es'
import { pl } from './messages/pl'
import type { Messages } from './messages/types'
import { uk } from './messages/uk'

const messages: Record<Language, Messages> = { pl, uk, en, es, de }

export function getMessages(language: Language): Messages {
  return messages[language]
}
