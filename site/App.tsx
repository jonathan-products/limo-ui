import { useState, useEffect, useRef } from "react"

import { MotionConfig } from "motion/react"
import { Search, Sun, Moon, Menu } from "lucide-react"
import { CommandPalette, Drawer } from "@limo-ui/react"
import { featuredCopy, projects, type CaseLocale } from "./cases/projects"
import { CaseRoute } from "./cases/Route"
import { catalog } from "./catalog"
import { Gallery, Detail, useGallery } from "./Gallery"
import { useTheme, TokenStudio } from "./theme"
import { Roadmap } from "./PlanPage"
import Docs from "./Docs"
import Playground from "./Playground"
import Home from "./Home"
import LibraryIndex from "./LibraryIndex"

const githubRepo = "https://github.com/jonathan-products/limo-ui"
const githubApi = "https://api.github.com/repos/jonathan-products/limo-ui"
const compactStars = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })

function GitHubLink() {
  const [stars, setStars] = useState<number>()
  useEffect(() => {
    // The same site is also shipped as an offline playground.
    if (!/^https?:$/.test(window.location.protocol)) return
    const controller = new AbortController()
    void (async () => {
      try {
        const response = await fetch(githubApi, { signal: controller.signal })
        if (!response.ok) return
        const data = await response.json()
        const count = data?.stargazers_count
        if (!controller.signal.aborted && Number.isSafeInteger(count) && count >= 0) {
          setStars(count)
        }
      } catch {
        // The repository link does not depend on the API being available.
      }
    })()
    return () => controller.abort()
  }, [])

  const count = stars?.toLocaleString("en-US")
  const label =
    count === undefined
      ? "Limo UI on GitHub"
      : `Limo UI on GitHub, ${count} ${stars === 1 ? "star" : "stars"}`
  return (
    <a className="site-btn github-link" href={githubRepo} aria-label={label} title={label}>
      <img src="./github-mark.svg" width={16} height={16} alt="" />
      {stars !== undefined && (
        <span className="github-count">{compactStars.format(stars).toLowerCase()}</span>
      )}
    </a>
  )
}

const installationPath = "docs/installation"
const pageLabels: Record<string, string> = {
  components: "Components",
  cases: "Cases",
  docs: "Installation",
  tokens: "Design tokens",
  roadmap: "Roadmap",
  playground: "Playground",
}
const pages = [
  ["", "Home"],
  ["components", "Components"],
  ["cases", "Cases"],
  ["playground", "Playground"],
  [installationPath, "Installation"],
  ["tokens", "Tokens"],
  ["roadmap", "Roadmap"],
]
const searchItems = [
  ...pages.map(([id, label]) => ({
    id: "#/" + id,
    label,
    group: "Pages",
    keywords:
      id === installationPath
        ? ["setup prompt", "get started"]
        : id === "cases"
          ? ["examples", "products"]
          : [],
  })),
  ...projects.map((entry) => ({
    id: "#/cases/" + entry.id,
    label: entry.name,
    group: "Cases",
    keywords: [entry.category, entry.categoryZh, entry.summary, entry.summaryZh],
  })),
  ...catalog.map((c) => ({
    id: c.url,
    label: c.title,
    group: c.category,
    keywords: [c.id, c.description],
  })),
]
export function App({ locale = "en" }: { locale?: CaseLocale } = {}) {
  const [hash, setHash] = useState(location.hash)
  const [, route = "", id, tab] = hash.split("/")
  const filters = useRef({ query: "", group: "" })
  const [caseSections, setCaseSections] = useState<[string, string][]>([])
  const [returnTo, setReturnTo] = useState<string>()
  const [search, setSearch] = useState(false)
  const [menu, setMenu] = useState(false)
  const theme = useTheme()
  const gallery = useGallery()
  const item = catalog.find((c) => c.id === id)
  const activeCase = projects.find((entry) => "#/cases/" + entry.id === hash)
  const workspace = Object.hasOwn(pageLabels, route)
  const pageLabel = pageLabels[route] ?? ""
  useEffect(() => {
    function change() {
      setReturnTo(["", "#/", "#/cases"].includes(location.hash) ? activeCase?.id : undefined)
      if (!location.hash || location.hash === "#/") filters.current = { query: "", group: "" }
      setHash(location.hash)
      setMenu(false)
      setSearch(false)
      window.scrollTo(0, 0)
    }
    function shortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setSearch(true)
      }
    }
    window.addEventListener("hashchange", change)
    if (!activeCase) window.addEventListener("keydown", shortcut)
    return () => {
      window.removeEventListener("hashchange", change)
      window.removeEventListener("keydown", shortcut)
    }
  }, [activeCase])
  useEffect(() => {
    document.title =
      (activeCase?.name ??
        (route === "cases" ? featuredCopy[locale].cases : document.querySelector("h1")?.textContent) ??
        "Playground") + " · Limo UI"
  }, [hash, activeCase, route, locale])
  useEffect(() => {
    if (route || !returnTo) return
    const card = document.getElementById("home-launch-" + returnTo)
    card?.focus({ preventScroll: true })
    card?.scrollIntoView?.({ block: "center" })
  }, [returnTo, route])
  if (activeCase) {
    return (
      <MotionConfig reducedMotion="user">
        <style>{theme.css}</style>
        <CaseRoute locale={locale} key={activeCase.id} project={activeCase} theme={theme} />
      </MotionConfig>
    )
  }
  const nav = (
    <nav aria-label="Main">
      {pages.map(([path, label]) => (
        <a
          key={path}
          href={"#/" + path}
          onClick={() => setMenu(false)}
          aria-current={route === path.split("/")[0] ? "page" : undefined}
        >
          {label}
        </a>
      ))}
    </nav>
  )
  const footer = (
    <footer className="page">
      Limo UI · MIT License <a href={"#/" + installationPath}>Documentation</a>
    </footer>
  )
  return (
    <MotionConfig reducedMotion="user">
      <style>{theme.css}</style>
      <div className={workspace ? "library-shell" : undefined}>
        {workspace && (
          <LibraryIndex
            route={route}
            caseSections={caseSections}
            current={route === "components" ? item?.id : undefined}
            onSearch={() => setSearch(true)}
          />
        )}
        <header className="topbar">
          <div className="page">
            {workspace && (
              <span className="library-crumb">
                <a href="#/">Home</a> /{" "}
                {item && route === "components" ? (
                  <>
                    <a href="#/components">Components</a> / {item.title}
                  </>
                ) : (
                  pageLabel
                )}
              </span>
            )}
            <a href="#/" className="brand">
              <img src="./limo.svg" alt="" />
              Limo UI
            </a>
            {nav}
            <div className="spacer" />
            <CommandPalette
              title="Search Limo UI"
              placeholder="Search components…"
              items={searchItems}
              open={search}
              onOpenChange={setSearch}
              onSelect={(url) => {
                setSearch(false)
                location.hash = url
              }}
              trigger={
                <button className="site-btn search" aria-keyshortcuts="Meta+K Control+K">
                  <Search size={16} />
                  <span>Search</span>
                  <kbd>⌘ K</kbd>
                </button>
              }
            />
            <button
              className="micro mode"
              title="Toggle theme"
              aria-label={"Switch to " + (theme.dark ? "light" : "dark") + " theme"}
              onClick={theme.toggle}
            >
              {theme.dark ? <Sun size={19} /> : <Moon size={18} />}
            </button>
            <GitHubLink />
            {!route && (
              <a className="header-browse" href="#/components">
                Browse library
              </a>
            )}
            <Drawer
              className="mobile-drawer"
              title="Limo UI"
              trigger={
                <button className="micro mobile-menu" aria-label="Open navigation">
                  <Menu size={21} />
                </button>
              }
              open={menu}
              onOpenChange={setMenu}
            >
              {nav}
            </Drawer>
          </div>
        </header>
        {route === "components" ? (
          item ? (
            <Detail key={id} item={item} tab={tab} theme={theme} />
          ) : (
            <Gallery g={gallery} theme={theme} />
          )
        ) : route === "cases" ? (
          <CaseRoute locale={locale} returnTo={returnTo} filters={filters} onSections={setCaseSections} />
        ) : route === "tokens" ? (
          <TokenStudio theme={theme} />
        ) : route === "docs" ? (
          <Docs />
        ) : route === "roadmap" ? (
          <Roadmap />
        ) : route === "playground" ? (
          <Playground theme={theme} />
        ) : (
          <Home locale={locale} />
        )}
        {workspace && footer}
      </div>
      {!workspace && footer}
    </MotionConfig>
  )
}
