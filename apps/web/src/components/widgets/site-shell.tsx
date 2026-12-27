import type { ReactNode } from 'react'

type Props = { language: string; children: ReactNode }

/** The document around every public page. */
export function SiteShell({ language, children }: Props) {
  return (
    <html lang={language}>
      <body className="min-h-dvh antialiased">
        <div className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-8 sm:py-12">{children}</div>
      </body>
    </html>
  )
}
