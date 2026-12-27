import type { Access } from 'payload'

/** There is one role, so every signed-in user is an administrator. */
export const administrators: Access = ({ req }) => Boolean(req.user)

export const nobody: Access = () => false
