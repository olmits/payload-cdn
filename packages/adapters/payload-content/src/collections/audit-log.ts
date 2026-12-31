import type { CollectionConfig } from 'payload'
import { administrators, nobody } from '../access'

export const auditActions = [
  'sign-in',
  'sign-out',
  'create',
  'update',
  'publish',
  'unpublish',
  'delete',
] as const

export type AuditAction = (typeof auditActions)[number]

/** Who did what, and when. Written only by the hooks in hooks/audit.ts. */
export const auditLog: CollectionConfig = {
  slug: 'audit-log',
  labels: { singular: 'Audit record', plural: 'Audit log' },
  admin: {
    useAsTitle: 'action',
    defaultColumns: ['createdAt', 'actorId', 'action', 'collection', 'documentId'],
    description: 'Actions are listed by user ID. "system" means a command-line script.',
  },
  defaultSort: '-createdAt',
  access: { read: administrators, create: nobody, update: nobody, delete: nobody },
  lockDocuments: false,
  fields: [
    // Text instead of a link, so that a record outlives the account.
    { name: 'actorId', type: 'text', required: true, index: true },
    { name: 'action', type: 'select', required: true, options: [...auditActions] },
    { name: 'collection', type: 'text', required: true },
    { name: 'documentId', type: 'text', required: true },
  ],
}
