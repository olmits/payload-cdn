import { type PayloadRequest, ValidationError } from 'payload'

/**
 * Lets a query inside a hook join the transaction of the change. Passing the whole request instead
 * would make Payload overwrite its language, and the change would then be saved in the wrong one.
 */
export const inTransactionOf = ({ transactionID }: PayloadRequest): Partial<PayloadRequest> =>
  transactionID ? { transactionID } : {}

export type Refusal = { path: string; message: string }

/** Stops the change and shows each message next to its field. */
export function refuse(collection: string, errors: Refusal[], req: PayloadRequest): never {
  throw new ValidationError({ collection, errors, req })
}

/** A relationship is an ID or, when Payload has loaded it, the whole document. */
export function idOf(relation: unknown): string | null {
  const id =
    typeof relation === 'object' && relation !== null && 'id' in relation ? relation.id : relation
  return typeof id === 'string' || typeof id === 'number' ? String(id) : null
}
