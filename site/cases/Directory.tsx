import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react"
import { ArrowRight, ArrowDown, ChevronDown, SearchX } from "lucide-react"
import { AdaptiveHeight, Button, SearchField } from "@limo-ui/react"
import { usePanelTransition } from "../navigationMotion"
import { catalog } from "../catalog"
import { ComponentLinks } from "./ComponentLinks"
import { Illustration } from "./Illustration"
import { available } from "./registry"
import { featuredCopy, type CaseLocale } from "./projects"
import { directoryCopy, groups, roadmap, type Proposal } from "./roadmap"
import "./directory.css"

type CaseEntry = (typeof available)[number]

function CaseCard({ project, query, locale }: { project: CaseEntry; query: string; locale: CaseLocale }) {
  const terms = searchTerms(query)
  const matched = project.components.filter((id) =>
    terms.some((term) => normalize(componentTerms([id])).includes(term)),
  )
  const links = [...new Set([...matched, ...project.components])].slice(0, 2)
  return (
    <article className="case-card">
      <Illustration id={project.id} />
      <div className="case-copy">
        <div className="case-meta">{locale === "en" ? project.category : project.categoryZh}</div>
        <h3>
          <a id={"launch-" + project.id} href={project.url} aria-describedby={"scenario-" + project.id}>
            {project.name}
            <ArrowRight size={17} aria-hidden />
          </a>
        </h3>
        <p id={"scenario-" + project.id}>{locale === "en" ? project.summary : project.summaryZh}</p>
      </div>
      <ComponentLinks ids={links} origin={project.id} />
    </article>
  )
}

type Filters = { query: string; group: string }
export type DirectoryProps = {
  locale?: CaseLocale
  returnTo?: string
  filters: RefObject<Filters & { reference?: string }>
  onSections: (links: [string, string][]) => void
}
const empty: Filters = { query: "", group: "" }
const index = new Map(catalog.map((c) => [c.id, c.title]))
const normalize = (text: string) => text.toLowerCase().replace(/[-_]/g, "")
const componentTerms = (ids: readonly string[]) => ids.map((id) => id + " " + index.get(id)).join(" ")
const live = available.map((project) => ({
  ...project,
  terms: normalize(
    [
      project.name,
      project.category,
      project.categoryZh,
      project.summary,
      project.summaryZh,
      componentTerms(project.components),
    ].join(" "),
  ),
}))
const plans = roadmap.map(({ group, items }) => ({
  group,
  items: items.map((item) => ({
    ...item,
    terms: normalize(
      [
        item.name,
        item.summary,
        item.summaryZh,
        componentTerms(item.related),
        item.building ? "in development 开发中" : "planned 已规划",
      ].join(" "),
    ),
  })),
}))

const searchTerms = (query: string) => query.trim().split(/\s+/).map(normalize).filter(Boolean)
function results({ query, group }: Filters, locale: CaseLocale) {
  const labels = directoryCopy[locale]
  const terms = searchTerms(query)
  const matches = (item: { terms: string }) => terms.every((term) => item.terms.includes(term))
  const active = groups.filter((g) => !group || group === g.id)
  const ready = active
    .map((g) => ({
      ...g,
      title: locale === "en" ? g.title : g.titleZh,
      items: live.filter((item) => item.group === g.id && matches(item)),
    }))
    .filter((g) => g.items.length)
  const upcoming = plans
    .filter((p) => active.some((g) => g.id === p.group))
    .map((p) => ({ ...p, items: p.items.filter(matches) }))
    .filter((p) => p.items.length)
  const sections: [string, string][] = ready.map((g) => ["case-" + g.id, g.title])
  if (upcoming.length) sections.push(["case-roadmap", labels.roadmap])
  if (!sections.length) sections.push(["case-search", labels.search])
  return {
    ready,
    upcoming,
    sections,
    liveCount: ready.flatMap((g) => g.items).length,
    planCount: upcoming.flatMap((g) => g.items).length,
  }
}

function Roadmap({
  upcoming,
  locale,
}: {
  upcoming: ReturnType<typeof results>["upcoming"]
  locale: CaseLocale
}) {
  const labels = directoryCopy[locale]
  return (
    <section tabIndex={-1} id="case-roadmap" aria-labelledby="case-roadmap-title">
      <h2 id="case-roadmap-title">{labels.roadmap}</h2>
      <p>{labels.hint}</p>
      {upcoming.map(({ group, items }) => (
        <div className="case-plan" key={group}>
          <div id={"plan-" + group}>
            {groups.find((g) => g.id === group)?.[locale === "en" ? "title" : "titleZh"]}
          </div>
          <ul aria-labelledby={"plan-" + group}>
            {items.map((item) => (
              <ProposalRow item={item} key={item.name} locale={locale} />
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
function ProposalRow({ item, locale }: { item: Proposal; locale: CaseLocale }) {
  const labels = directoryCopy[locale]
  return (
    <li>
      <div>
        <div className="case-plan-heading">
          <h3>{item.name}</h3>
          <span data-building={!!item.building}>{item.building ? labels.building : labels.planned}</span>
        </div>
        <p>{locale === "en" ? item.summary : item.summaryZh}</p>
      </div>
      <ComponentLinks ids={item.related} origin={item.name} />
    </li>
  )
}
function reveal(id: string) {
  const target = document.getElementById(id)
  target?.focus({ preventScroll: true })
  target?.scrollIntoView?.({
    block: id.startsWith("launch-") || id.startsWith("reference-") ? "center" : "start",
  })
}

export default function Directory({ filters, returnTo, onSections, locale = "en" }: DirectoryProps) {
  const labels = directoryCopy[locale]
  const [reference] = useState(filters.current.reference)
  const [filter, setFilter] = useState(() => {
    const { query, group } = filters.current
    if (!returnTo) return { query, group }
    const { ready } = results({ query, group }, locale)
    return ready.some((g) => g.items.some((i) => i.id === returnTo)) ? { query, group } : empty
  })
  const collection = usePanelTransition<HTMLElement>(
    filter.group,
    "filter",
    ":scope > .case-results > .limo-natural",
  )
  const field = useRef<HTMLInputElement>(null)
  const { ready, upcoming, sections, liveCount, planCount } = useMemo(
    () => results(filter, locale),
    [filter, locale],
  )
  useLayoutEffect(() => {
    filters.current = filter
    onSections(sections)
  }, [filters, filter, onSections, sections])
  useEffect(() => {
    if (returnTo) reveal("launch-" + returnTo)
    else if (reference) reveal(reference)
  }, [returnTo, reference])
  return (
    <main
      ref={collection}
      className="page cases"
      onClickCapture={(event) => {
        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        const link =
          event.target instanceof Element && event.target.closest<HTMLAnchorElement>(".case-links a")
        if (link) filters.current = { ...filter, reference: link.id }
      }}
    >
      <div className="case-directory-head">
        <div className="case-heading">
          <h1>{featuredCopy[locale].cases}</h1>
          <div className="case-totals" role="status">
            <span>
              {liveCount}
              {labels.live}
            </span>
            {!!planCount && (
              <button onClick={() => reveal("case-roadmap")}>
                {planCount}
                {labels.upcoming} <ArrowDown size={13} aria-hidden />
              </button>
            )}
          </div>
        </div>
        <div className="case-filters" role="search" aria-label={labels.directory}>
          <SearchField
            ref={field}
            id="case-search"
            placeholder={labels.search}
            clearLabel={labels.clear}
            aria-label={labels.search}
            value={filter.query}
            onValueChange={(query) => setFilter({ ...filter, query })}
          />
          <div className="case-select">
            <span>
              {groups.find((g) => g.id === filter.group)?.[locale === "en" ? "short" : "titleZh"] ??
                labels.all}
            </span>
            <select
              aria-label={labels.filter}
              value={filter.group}
              onChange={(e) => setFilter({ ...filter, group: e.currentTarget.value })}
            >
              <option value="">{labels.all}</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {locale === "en" ? g.title : g.titleZh}
                </option>
              ))}
            </select>
            <ChevronDown size={15} aria-hidden />
          </div>
        </div>
      </div>
      <AdaptiveHeight className="case-results">
        {!!liveCount && (
          <div className="case-ready">
            {ready.map(({ id, title, items }) => (
              <section
                key={id}
                data-count={items.length}
                className="case-group"
                tabIndex={-1}
                id={"case-" + id}
                aria-labelledby={"group-" + id}
              >
                <h2 id={"group-" + id}>{title}</h2>
                <div className="case-grid">
                  {items.map((project) => (
                    <CaseCard locale={locale} key={project.id} project={project} query={filter.query} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
        {!!planCount && <Roadmap upcoming={upcoming} locale={locale} />}
        {!liveCount && !planCount && (
          <div className="case-no-results">
            <SearchX size={24} aria-hidden />
            <h2>{labels.missing}</h2>
            <p>{labels.tryAgain}</p>
            <Button
              variant="secondary"
              onClick={() => {
                setFilter(empty)
                field.current?.focus()
              }}
            >
              {labels.reset}
            </Button>
          </div>
        )}
      </AdaptiveHeight>
    </main>
  )
}
