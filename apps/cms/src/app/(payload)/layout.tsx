import '@payloadcms/next/css'
import config from '@payload-config'
import { handleServerFunctions, RootLayout } from '@payloadcms/next/layouts'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import type { ServerFunctionClient } from 'payload'
import type { ReactNode } from 'react'
import { isAdminHost } from '@/admin-host'
import { importMap } from './admin/importMap'

async function requireAdminHost(): Promise<void> {
  if (!isAdminHost((await headers()).get('host'))) notFound()
}

const serverFunction: ServerFunctionClient = async (args) => {
  'use server'
  // Server functions can be called without loading this layout, so they check the host as well.
  await requireAdminHost()
  return handleServerFunctions({ ...args, config, importMap })
}

export default async function PayloadLayout({ children }: { children: ReactNode }) {
  await requireAdminHost()
  return (
    <RootLayout config={config} importMap={importMap} serverFunction={serverFunction}>
      {children}
    </RootLayout>
  )
}
