import type { CollectionConfig, CollectionSlug, PayloadRequest } from 'payload'
import type { AuditAction } from '../collections/audit-log'
import { inTransactionOf } from './request'

type Entry = { collection: string; documentId: number | string; action: AuditAction }

/** Joins the transaction of the action, so neither can be saved without the other. */
async function record(req: PayloadRequest, { collection, documentId, action }: Entry) {
  await req.payload.create({
    collection: 'audit-log',
    data: {
      actorId: req.user ? String(req.user.id) : 'system',
      action,
      collection,
      documentId: String(documentId),
    },
    depth: 0,
    overrideAccess: true,
    req: inTransactionOf(req),
  })
}

/** Adds a record for every change, and for sign-ins and sign-outs. */
export function withAudit(config: CollectionConfig): CollectionConfig {
  const { hooks = {} } = config
  const collection = config.slug as CollectionSlug
  const hasDrafts = Boolean(config.versions)

  /** Whether visitors can see the document, whatever newer drafts exist. */
  async function isPublic(req: PayloadRequest, id: number | string): Promise<boolean> {
    const { totalDocs } = await req.payload.count({
      collection,
      where: { and: [{ id: { equals: id } }, { _status: { equals: 'published' } }] },
      overrideAccess: true,
      req: inTransactionOf(req),
    })
    return totalDocs > 0
  }

  const contextKey = (id: number | string) => `audit:${collection}:${id}:wasPublic`

  return {
    ...config,
    hooks: {
      ...hooks,
      beforeChange: [
        ...(hooks.beforeChange ?? []),
        async ({ data, operation, originalDoc, req }) => {
          if (hasDrafts && operation === 'update') {
            req.context[contextKey(originalDoc.id)] = await isPublic(req, originalDoc.id)
          }
          return data
        },
      ],
      afterChange: [
        ...(hooks.afterChange ?? []),
        async ({ doc, operation, req }) => {
          let action: AuditAction = operation
          if (hasDrafts && doc._status === 'published') action = 'publish'
          else if (req.context[contextKey(doc.id)] && !(await isPublic(req, doc.id))) {
            action = 'unpublish'
          }
          await record(req, { collection, documentId: doc.id, action })
          return doc
        },
      ],
      afterDelete: [
        ...(hooks.afterDelete ?? []),
        ({ id, req }) => record(req, { collection, documentId: id, action: 'delete' }),
      ],
      ...(config.auth && {
        afterLogin: [
          ...(hooks.afterLogin ?? []),
          ({ user, req }) => record(req, { collection, documentId: user.id, action: 'sign-in' }),
        ],
        afterLogout: [
          ...(hooks.afterLogout ?? []),
          ({ req }) =>
            req.user && record(req, { collection, documentId: req.user.id, action: 'sign-out' }),
        ],
      }),
    },
  }
}
