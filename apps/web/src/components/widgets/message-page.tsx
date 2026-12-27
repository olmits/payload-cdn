type Props = { language: string; title: string; description: string }

/** A page that only tells visitors something, such as "not found". */
export function MessagePage({ language, title, description }: Props) {
  return (
    <main lang={language} className="flex flex-col gap-3">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted-foreground">{description}</p>
    </main>
  )
}
