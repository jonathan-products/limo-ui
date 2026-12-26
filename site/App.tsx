import { useState, useEffect, useRef } from "react"

import { pageMotion, usePageTransition, type PageMotion } from "./navigationMotion"
import { MotionConfig } from "motion/react"
import { Search, Sun, Moon, Menu } from "lucide-react"
import { CommandPalette, Drawer } from "@limo-ui/react"
import { featuredCopy, projects } from "./cases/projects"
import { CaseRoute } from "./cases/Route"
import { catalog } from "./catalog"
import { Gallery, Detail, useGallery } from "./Gallery"
import { useTheme, TokenStudio } from "./theme"
import { Roadmap } from "./PlanPage"
import Docs from "./Docs"
import Playground from "./Playground"
import Home from "./Home"
import LibraryIndex from "./LibraryIndex"
import { LocaleProvider, LanguageControl, useLocale } from "./i18n"

const githubRepo = "https://github.com/jonathan-products/limo-ui"
const githubApi = "https://api.github.com/repos/jonathan-products/limo-ui"

function GitHubLink() {
  const { locale, t } = useLocale()
  const compactStars = new Intl.NumberFormat(locale, {
    notation: "compact",
    maximumFractionDigits: 1,
  })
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

  const count = stars?.toLocaleString(locale)
  const label =
    count === undefined
      ? t("Limo UI on GitHub")
      : locale === "zh-CN"
        ? `Limo UI 的 GitHub 仓库，${count} 个 Star`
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
export function App() {
  return (
    <LocaleProvider>
      <SiteApp />
    </LocaleProvider>
  )
}

function SiteApp() {
  const { locale, t, text } = useLocale()
  const localizedSearchItems = searchItems.map((item) => ({
    ...item,
    label: text(item.label),
    group: text(item.group),
    keywords: [...item.keywords, item.label, ...item.keywords.map(text)],
  }))
  const [{ hash, enter }, setPage] = useState<{ hash: string; enter?: PageMotion }>(() => ({
    hash: location.hash,
    enter: ["/guides/", "/zh-cn/guides/"].some((path) =>
      document.referrer.startsWith(location.origin + path),
    )
      ? "push"
      : undefined,
  }))
  const transition = usePageTransition()
  const lastHash = useRef(hash)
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
  const pageLabel = text(pageLabels[route] ?? "")
  useEffect(() => {
    function change() {
      // Back can cross language queries without firing hashchange. Handle each route once.
      const next = location.hash
      if (next === lastHash.current) return
      lastHash.current = next
      const [, nextRoute, nextId] = next.split("/")
      const sameDetail = route === "components" && !!item && nextRoute === route && nextId === item.id
      transition(pageMotion(hash, next), (enter) => {
        setReturnTo(["", "#/", "#/cases"].includes(next) ? activeCase?.id : undefined)
        if (!next || next === "#/") filters.current = { query: "", group: "" }
        setPage({ hash: next, enter })
        setMenu(false)
        setSearch(false)
        if (!sameDetail) window.scrollTo(0, 0)
      })
    }
    function shortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setSearch(true)
      }
    }
    window.addEventListener("popstate", change)
    window.addEventListener("hashchange", change)
    if (!activeCase) window.addEventListener("keydown", shortcut)
    return () => {
      window.removeEventListener("popstate", change)
      window.removeEventListener("hashchange", change)
      window.removeEventListener("keydown", shortcut)
    }
  }, [activeCase, hash, item, route, transition])
  useEffect(() => {
    document.title =
      (activeCase?.name ??
        (route === "cases" ? featuredCopy[locale].cases : document.querySelector("h1")?.textContent) ??
        t("Playground")) + " · Limo UI"
    document
      .querySelector<HTMLMetaElement>('meta[name="description"]')
      ?.setAttribute(
        "content",
        t("Explore interactive React components for everyday interfaces and AI workflows."),
      )
  }, [hash, activeCase, route, locale, t])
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
        <CaseRoute locale={locale} key={activeCase.id} project={activeCase} theme={theme} enter={!!enter} />
      </MotionConfig>
    )
  }
  const nav = (
    <nav aria-label={t("Main")}>
      {pages.map(([path, label]) => (
        <a
          key={path}
          href={"#/" + path}
          onClick={() => setMenu(false)}
          aria-current={route === path.split("/")[0] ? "page" : undefined}
        >
          {text(label)}
        </a>
      ))}
    </nav>
  )
  const footer = (
    <footer className="page">
      Limo UI · {t("MIT License")} <a href={"#/" + installationPath}>{t("Documentation")}</a>
    </footer>
  )
  return (
    <MotionConfig reducedMotion="user">
      <style>{theme.css}</style>
      <div className={workspace ? "library-shell" : undefined} data-limo-enter={enter}>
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
                <a href="#/">{t("Home")}</a> /{" "}
                {item && route === "components" ? (
                  <>
                    <a href="#/components">{t("Components")}</a> / {item.title}
                  </>
                ) : (
                  pageLabel
                )}
              </span>
            )}
            <a href="#/" className="brand" aria-label="Limo UI">
              <img src="./limo.svg" alt="" />
              Limo UI
            </a>
            {nav}
            <div className="spacer" />
            <CommandPalette
              title={t("Search Limo UI")}
              placeholder={t("Search components…")}
              items={localizedSearchItems}
              open={search}
              onOpenChange={setSearch}
              onSelect={(url) => {
                setSearch(false)
                location.hash = url
              }}
              trigger={
                <button className="site-btn search" aria-keyshortcuts="Meta+K Control+K">
                  <Search size={16} />
                  <span>{t("Search")}</span>
                  <kbd>⌘ K</kbd>
                </button>
              }
            />
            <button
              className="micro mode"
              title={t("Toggle theme")}
              aria-label={t(theme.dark ? "Switch to light theme" : "Switch to dark theme")}
              onClick={theme.toggle}
            >
              {theme.dark ? <Sun size={19} /> : <Moon size={18} />}
            </button>
            <LanguageControl />
            <GitHubLink />
            {!route && (
              <a className="header-browse" href="#/components">
                {t("Browse library")}
              </a>
            )}
            <Drawer
              className="mobile-drawer"
              title="Limo UI"
              trigger={
                <button className="micro mobile-menu" aria-label={t("Open navigation")}>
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
          <Home />
        )}
        {workspace && footer}
      </div>
      {!workspace && footer}
    </MotionConfig>
  )
}
