import { ArrowUpRight } from "lucide-react"
import { useLocale } from "../i18n"
import { catalog } from "../catalog"

export function ComponentLinks({
  ids,
  newTab = false,
  origin,
}: {
  ids: readonly string[]
  newTab?: boolean
  origin?: string
}) {
  const { href } = useLocale()
  return (
    <div className="case-links">
      {ids.map((id) => {
        const item = catalog.find((entry) => entry.id === id)
        if (!item) throw new Error("Unknown case component: " + id)
        return (
          <a
            key={id}
            id={origin && "reference-" + origin + "-" + id}
            href={newTab ? href(item.url) : item.url}
            target={newTab ? "_blank" : undefined}
            rel={newTab ? "noopener" : undefined}
          >
            {item.title}
            <ArrowUpRight size={13} aria-hidden />
          </a>
        )
      })}
    </div>
  )
}
