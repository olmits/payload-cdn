import { RichText as LexicalRichText } from '@payloadcms/richtext-lexical/react'
import { isAllowedLink, type RichTextBody } from '@repo/payload-content'

/** Renders CMS text as components. Unknown content is left out, never inserted as HTML. */
export function RichText({ body }: { body: RichTextBody }) {
  return (
    <LexicalRichText
      data={body}
      className="flex flex-col gap-4 leading-7 [&_a]:underline [&_a]:underline-offset-4 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:text-xl [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
      converters={({ defaultConverters }) => ({
        ...defaultConverters,
        link: ({ node, nodesToJSX }) => {
          const children = nodesToJSX({ nodes: node.children })
          const { url, newTab } = node.fields
          if (!isAllowedLink(url)) return <span>{children}</span>
          const target = newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {}
          return (
            <a href={url} {...target}>
              {children}
            </a>
          )
        },
      })}
    />
  )
}
