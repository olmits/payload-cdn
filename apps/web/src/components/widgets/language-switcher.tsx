import { buttonVariants } from '@/components/ui/button'

type Props = {
  label: string
  current: string
  languages: { code: string; name: string; href: string }[]
}

/** Plain links, so switching works without JavaScript and loads the page in its own language. */
export function LanguageSwitcher({ label, current, languages }: Props) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-2">
        {languages.map(({ code, name, href }) => (
          <li key={code}>
            <a
              href={href}
              hrefLang={code}
              lang={code}
              aria-current={code === current ? 'page' : undefined}
              className={buttonVariants({ variant: code === current ? 'secondary' : 'outline' })}
            >
              {name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
