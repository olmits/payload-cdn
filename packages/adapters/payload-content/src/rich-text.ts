import {
  BoldFeature,
  HeadingFeature,
  ItalicFeature,
  LinkFeature,
  lexicalEditor,
  OrderedListFeature,
  ParagraphFeature,
  UnorderedListFeature,
} from '@payloadcms/richtext-lexical'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'

export type RichTextBody = SerializedEditorState

const ALLOWED_LINK = /^(https?:\/\/|mailto:)[^\s]+$/i

export function isAllowedLink(url: unknown): url is string {
  return typeof url === 'string' && ALLOWED_LINK.test(url)
}

export const bodyEditor = lexicalEditor({
  features: [
    ParagraphFeature(),
    HeadingFeature({ enabledHeadingSizes: ['h2', 'h3'] }),
    BoldFeature(),
    ItalicFeature(),
    OrderedListFeature(),
    UnorderedListFeature(),
    // Links to documents need a page address for each document, which does not exist yet.
    LinkFeature({ enabledCollections: [] }),
  ],
})

type Node = { type?: string; text?: unknown; fields?: { url?: unknown }; children?: Node[] }

function* walk(node: Node): Generator<Node> {
  yield node
  for (const child of node.children ?? []) yield* walk(child)
}

function nodesOf(body: unknown): Node[] {
  const root = (body as { root?: Node } | null | undefined)?.root
  return root ? [...walk(root)] : []
}

/** An editor that was opened and left empty still stores an empty paragraph. */
export function hasText(body: unknown): body is RichTextBody {
  return nodesOf(body).some((node) => typeof node.text === 'string' && node.text.trim() !== '')
}

export function hasOnlyAllowedLinks(body: unknown): boolean {
  return nodesOf(body)
    .filter((node) => node.type === 'link' || node.type === 'autolink')
    .every((node) => isAllowedLink(node.fields?.url))
}
