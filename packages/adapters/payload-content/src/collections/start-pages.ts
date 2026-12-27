import { type CollectionConfig, ValidationError } from 'payload'
import { administrators } from '../access'
import { bodyEditor, hasOnlyAllowedLinks } from '../rich-text'

export const startPages: CollectionConfig = {
  slug: 'start-pages',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'site', '_status'] },
  access: {
    read: administrators,
    readVersions: administrators,
    create: administrators,
    update: administrators,
    delete: administrators,
  },
  versions: { drafts: true },
  fields: [
    { name: 'site', type: 'relationship', relationTo: 'sites', required: true, unique: true },
    // Text is not marked as required, because a page may be published before every translation
    // is finished. Unfinished languages are not shown to visitors.
    { name: 'title', type: 'text', localized: true, maxLength: 70 },
    { name: 'description', type: 'textarea', localized: true, maxLength: 160 },
    {
      name: 'body',
      type: 'richText',
      localized: true,
      editor: bodyEditor,
      hooks: {
        beforeChange: [
          ({ value, req }) => {
            if (hasOnlyAllowedLinks(value)) return value
            const message = 'Links must start with https://, http:// or mailto:.'
            throw new ValidationError({ errors: [{ path: 'body', message }], req })
          },
        ],
      },
    },
  ],
}
