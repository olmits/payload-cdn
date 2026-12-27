import config from '@payload-config'

import { getPayload } from 'payload'
import type { StartPage } from '../src/payload-types'

const ADDRESS = 'jdg.localhost'

const text = {
  pl: {
    title: 'Kalkulatory dla JDG',
    description: 'Proste narzędzia podatkowe dla osób prowadzących działalność w Polsce.',
    body: 'Przygotowujemy kalkulatory, które pomogą porównać formy opodatkowania. Zajrzyj tu wkrótce.',
  },
  uk: {
    title: 'Калькулятори для ФОП у Польщі',
    description: 'Прості податкові інструменти для підприємців, які працюють у Польщі.',
    body: 'Ми готуємо калькулятори, які допоможуть порівняти форми оподаткування. Завітайте згодом.',
  },
}

function richText(value: string): NonNullable<StartPage['body']> {
  const block = { version: 1, direction: null, format: '' as const, indent: 0 }
  const child = {
    type: 'text',
    version: 1,
    text: value,
    format: 0,
    detail: 0,
    mode: 'normal',
    style: '',
  }
  const paragraph = { ...block, type: 'paragraph', textFormat: 0, textStyle: '', children: [child] }
  return { root: { ...block, type: 'root', children: [paragraph] } }
}

const payload = await getPayload({ config })

const existing = await payload.find({
  collection: 'sites',
  where: { 'addresses.host': { equals: ADDRESS } },
  limit: 1,
})

if (existing.docs.length > 0) {
  payload.logger.info(`The sample site already exists at ${ADDRESS}. Nothing was changed.`)
} else {
  const site = await payload.create({
    collection: 'sites',
    data: {
      name: 'JDG',
      addresses: [{ host: ADDRESS }],
      languages: ['pl', 'uk'],
      defaultLanguage: 'pl',
      launched: false,
    },
  })
  const page = await payload.create({
    collection: 'start-pages',
    locale: 'pl',
    data: { site: site.id, ...text.pl, body: richText(text.pl.body), _status: 'published' },
  })
  await payload.update({
    collection: 'start-pages',
    id: page.id,
    locale: 'uk',
    data: { ...text.uk, body: richText(text.uk.body), _status: 'published' },
  })
  payload.logger.info(`Created the sample site at ${ADDRESS}.`)
}

await payload.destroy()
process.exit(0)
