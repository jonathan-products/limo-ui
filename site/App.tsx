import { useState, useEffect } from "react"

import { MotionConfig } from "motion/react"
import { ArrowUpRight, Search, Sun, Moon, Menu } from "lucide-react"
import { CommandPalette, Drawer } from "@limo-ui/react"
import { catalog } from "./catalog"
import { Gallery, Detail, useGallery } from "./Gallery"
import { useTheme, TokenStudio } from "./theme"
import { Roadmap } from "./PlanPage"
import Docs from "./Docs"
import Playground from "./Playground"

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

const pages = [
  ["", "Playground"],
  ["components", "Components"],
  ["tokens", "Tokens"],
  ["roadmap", "Roadmap"],
]
const searchItems = [
  ...[...pages, ["docs", "Get started"]].map(([id, label]) => ({ id: "#/" + id, label, group: "Pages" })),
  ...catalog.map((c) => ({
    id: c.url,
    label: c.title,
    group: c.category,
    keywords: [c.id, c.description],
  })),
]
export function App() {
  const [hash, setHash] = useState(location.hash)
  const [, route = "", id, tab] = hash.split("/")
  const [search, setSearch] = useState(false)
  const [menu, setMenu] = useState(false)
  const theme = useTheme()
  const gallery = useGallery()
  const item = catalog.find((c) => c.id === id)
  useEffect(() => {
    function change() {
      setHash(location.hash)
      setMenu(false)
      window.scrollTo(0, 0)
    }
    function shortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setSearch(true)
      }
    }
    window.addEventListener("hashchange", change)
    window.addEventListener("keydown", shortcut)
    return () => {
      window.removeEventListener("hashchange", change)
      window.removeEventListener("keydown", shortcut)
    }
  }, [])
  useEffect(() => {
    document.title = (document.querySelector("h1")?.textContent ?? "Playground") + " · Limo UI"
  }, [hash])
  const nav = (
    <nav aria-label="Main">
      {pages.map(([path, label]) => (
        <a
          key={path}
          href={"#/" + path}
          onClick={() => setMenu(false)}
          aria-current={route === path ? "page" : undefined}
        >
          {label}
        </a>
      ))}
    </nav>
  )
  const guide = (
    <a className="get-started" href="#/docs" onClick={() => setMenu(false)}>
      Get started <ArrowUpRight size={16} />
    </a>
  )
  return (
    <MotionConfig reducedMotion="user">
      <style>{theme.css}</style>
      <header className="topbar">
        <div className="page">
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
          {guide}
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
            {guide}
          </Drawer>
        </div>
      </header>
      {route === "components" ? (
        item ? (
          <Detail key={id} item={item} code={tab === "code"} theme={theme} />
        ) : (
          <Gallery g={gallery} theme={theme} />
        )
      ) : route === "tokens" ? (
        <TokenStudio theme={theme} />
      ) : route === "docs" ? (
        <Docs />
      ) : route === "roadmap" ? (
        <Roadmap />
      ) : (
        <Playground theme={theme} />
      )}
      <footer className="page">
        Limo UI · MIT License <a href="#/docs">Documentation</a>
      </footer>
    </MotionConfig>
  )
}
