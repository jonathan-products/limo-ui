import { useEffect, useRef, useState } from "react"
import {
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  BookOpen,
  SlidersHorizontal,
  FlaskConical,
  Map,
  Layers3,
  PanelsTopLeft,
} from "lucide-react"
import { caseGroups } from "./cases/registry"
import { catalog, categories } from "./catalog"

const sections: Record<string, readonly [string, string][]> = {
  cases: [
    ...caseGroups.map(({ id, title }): [string, string] => ["case-" + id, title]),
    ["case-roadmap", "Case roadmap"],
  ],
  docs: [
    ["manual-installation", "Manual installation"],
    ["customize-theme", "Customize the theme"],
    ["connect-application", "Connect your application"],
    ["credits", "Credits"],
  ],
  tokens: [
    ["token-editor", "Theme editor"],
    ["theme-css", "Theme CSS"],
    ["token-layers", "Token layers"],
  ],
  playground: [
    ["playground-controls", "Controls"],
    ["playground-previews", "Previews"],
  ],
  roadmap: [
    ["roadmap-filters", "Filters"],
    ["roadmap-phases", "Phases"],
  ],
}

export default function LibraryIndex({
  route,
  current,
  onSearch,
}: {
  route: string
  current?: string
  onSearch: () => void
}) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [closed, setClosed] = useState<string[]>([])
  const index = useRef<HTMLElement>(null)
  useEffect(() => {
    setMobileOpen(false)
  }, [route, current])
  useEffect(() => {
    if (!current || collapsed) return
    const category = catalog.find((entry) => entry.id === current)?.category
    if (category) setClosed((previous) => previous.filter((name) => name !== category))
    const frame = requestAnimationFrame(() => {
      const nav = index.current
      const selected = nav?.querySelector<HTMLElement>('a[aria-current="page"]')
      if (!nav || !selected) return
      const scroller = getComputedStyle(nav).overflowY === "visible" ? (nav.parentElement ?? nav) : nav
      const bounds = scroller.getBoundingClientRect()
      const item = selected.getBoundingClientRect()
      if (item.top < bounds.top || item.bottom > bounds.bottom) {
        scroller.scrollTop += item.top - bounds.top - 12
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [current, collapsed])
  return (
    <aside
      className={
        "library-sidebar" + (collapsed ? " is-collapsed" : "") + (mobileOpen ? " mobile-open" : "")
      }
    >
      <div className="library-brand-row">
        <a href="#/" className="brand">
          <img src="./limo.svg" alt="" /> Limo UI
        </a>
        <button
          className="micro"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
        <button
          className="mobile-index-toggle"
          aria-expanded={mobileOpen}
          onClick={() => {
            setCollapsed(false)
            setMobileOpen(!mobileOpen)
          }}
        >
          {route === "components" ? "Component index" : "Page navigation"} <ChevronDown size={16} />
        </button>
      </div>
      {!collapsed && (
        <div className="library-tools">
          <button className="library-search" onClick={onSearch}>
            <Search size={16} /> Search <kbd>⌘ K</kbd>
          </button>
          <nav className="library-primary" aria-label="Library navigation">
            <a
              href="#/components"
              aria-current={route === "components" ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
            >
              <Layers3 size={16} /> Components
            </a>
            <a
              href="#/cases"
              aria-current={route === "cases" ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
            >
              <PanelsTopLeft size={16} /> Cases
            </a>
            <a
              href="#/docs/installation"
              aria-current={route === "docs" ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
            >
              <BookOpen size={16} /> Installation
            </a>
            <a
              href="#/tokens"
              aria-current={route === "tokens" ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
            >
              <SlidersHorizontal size={16} /> Design tokens
            </a>
            <a
              href="#/playground"
              aria-current={route === "playground" ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
            >
              <FlaskConical size={16} /> Playground
            </a>
            <a
              href="#/roadmap"
              aria-current={route === "roadmap" ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
            >
              <Map size={16} /> Roadmap
            </a>
          </nav>
        </div>
      )}
      {!collapsed && route === "components" && (
        <nav ref={index} aria-label="Component index" className="library-index">
          <a
            className="library-overview"
            href="#/components"
            aria-current={!current ? "page" : undefined}
            onClick={() => setMobileOpen(false)}
          >
            All components
          </a>
          {categories
            .filter((category) => category !== "All")
            .map((category) => {
              const entries = catalog
                .filter((entry) => entry.category === category)
                .sort((a, b) => a.title.localeCompare(b.title))
              const expanded = !closed.includes(category)
              return (
                <div className="index-group" key={category}>
                  <button
                    aria-expanded={expanded}
                    onClick={() =>
                      setClosed((previous) =>
                        expanded ? [...previous, category] : previous.filter((name) => name !== category),
                      )
                    }
                  >
                    {category} <span>{entries.length}</span>
                    <ChevronDown size={15} />
                  </button>
                  {expanded && (
                    <div className="index-links">
                      {entries.map((entry) => (
                        <a
                          key={entry.id}
                          href={entry.url}
                          onClick={() => setMobileOpen(false)}
                          aria-current={current === entry.id ? "page" : undefined}
                        >
                          {entry.title}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
        </nav>
      )}
      {!collapsed && route !== "components" && (
        <nav className="library-index page-index" aria-label="Page sections">
          <p>On this page</p>
          {sections[route]?.map(([id, label]) => (
            <button
              key={id}
              onClick={() => {
                setMobileOpen(false)
                requestAnimationFrame(() => {
                  const target = document.getElementById(id)
                  target?.focus({ preventScroll: true })
                  target?.scrollIntoView({ block: "start" })
                })
              }}
            >
              {label}
            </button>
          ))}
        </nav>
      )}
    </aside>
  )
}
