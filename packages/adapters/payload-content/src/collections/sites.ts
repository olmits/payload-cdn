import { normalizeAddress } from '@repo/site-content'
import type { CollectionConfig } from 'payload'
import { administrators, nobody } from '../access'
import { languageOptions } from '../languages'

export const sites: CollectionConfig = {
  slug: 'sites',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'defaultLanguage', 'launched'] },
  access: {
    read: administrators,
    create: administrators,
    update: administrators,
    delete: nobody,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'addresses',
      type: 'array',
      required: true,
      minRows: 1,
      admin: { description: 'The first address is used in links from search engines.' },
      fields: [
        {
          name: 'host',
          type: 'text',
          required: true,
          unique: true,
          admin: { placeholder: 'example.pl' },
          hooks: {
            beforeValidate: [
              ({ value }) =>
                typeof value === 'string' ? (normalizeAddress(value.trim()) ?? value) : value,
            ],
          },
        },
      ],
    },
    { name: 'languages', type: 'select', hasMany: true, required: true, options: languageOptions },
    {
      name: 'defaultLanguage',
      type: 'select',
      required: true,
      options: languageOptions,
      validate: (value: unknown, { siblingData }: { siblingData: { languages?: unknown } }) => {
        const offered = Array.isArray(siblingData.languages) ? siblingData.languages : []
        return offered.includes(value) || 'Choose one of the languages this site offers.'
      },
    },
    {
      name: 'launched',
      type: 'checkbox',
      required: true,
      defaultValue: false,
      admin: { description: 'Search engines are asked to ignore the site until it is launched.' },
    },
  ],
}
