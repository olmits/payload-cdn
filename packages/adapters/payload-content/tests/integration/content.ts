import type { RichTextBody } from '../../src/index'

export function richText(text: string, link?: string): RichTextBody {
  const textNode = {
    type: 'text',
    version: 1,
    text,
    format: 0,
    detail: 0,
    mode: 'normal',
    style: '',
  }
  const child = link
    ? {
        type: 'link',
        version: 3,
        id: 'link-1',
        fields: { linkType: 'custom', url: link, newTab: false },
        children: [textNode],
        direction: null,
        format: '',
        indent: 0,
      }
    : textNode
  return {
    root: {
      type: 'root',
      version: 1,
      direction: null,
      format: '',
      indent: 0,
      children: [
        {
          type: 'paragraph',
          version: 1,
          direction: null,
          format: '',
          indent: 0,
          textFormat: 0,
          textStyle: '',
          children: [child],
        },
      ],
    },
  } as unknown as RichTextBody
}

export const pageText = (title: string) => ({
  title,
  description: `${title} description`,
  body: richText(`${title} body`),
})
