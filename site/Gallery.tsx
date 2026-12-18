import { motion } from "motion/react"
import { useState } from "react"
import {
  Bookmark,
  Braces,
  CodeXml,
  Grid2x2,
  List,
  Maximize2,
  RotateCcw,
  SlidersHorizontal,
  ArrowLeft,
  ArrowUpRight,
} from "lucide-react"
import { Button, Drawer } from "@limo-ui/react"
import Wave from "./Wave"
import { catalog, categories, type Category, type Entry } from "./catalog"
import { CodeBlock, CopyButton } from "./CodeBlock"
import { Editor, type ThemeSettings } from "./theme"

function Customize({ theme }: { theme: ThemeSettings }) {
  return (
    <Drawer
      title="Customize"
      description="Changes apply across all previews."
      trigger={
        <button className="site-btn customize">
          <SlidersHorizontal size={16} />
          Customize
        </button>
      }
    >
      <Editor theme={theme} />
      <div className="custom-actions">
        <CopyButton text={theme.css} label="Copy CSS" />
        <a href="#/tokens">
          Design tokens <ArrowUpRight size={15} />
        </a>
      </div>
    </Drawer>
  )
}

export function Preview({ item }: { item: Entry }) {
  return (
    <div data-component={item.id} className="preview" data-ui="">
      <item.View />
    </div>
  )
}
function CodeLink({ item }: { item: Entry }) {
  return (
    <a
      href={item.url + "/code"}
      className="micro"
      aria-label={"View " + item.title + " code"}
      title="View code"
    >
      <CodeXml size={17} />
    </a>
  )
}

function readBookmarks(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem("limo:saved") ?? "[]")
    return catalog.filter((c) => Array.isArray(raw) && raw.includes(c.id)).map((c) => c.id)
  } catch {
    return []
  }
}
export function useGallery() {
  const [category, setCategory] = useState<Category>("All")
  const [list, setList] = useState(false)
  const [saved, setSaved] = useState(readBookmarks)
  const [onlySaved, setOnlySaved] = useState(false)
  const items = catalog.filter(
    (item) => (category === "All" || item.category === category) && (!onlySaved || saved.includes(item.id)),
  )
  function bookmark(id: string) {
    const next = saved.includes(id) ? saved.filter((it) => id !== it) : [...saved, id]
    setSaved(next)
    try {
      localStorage.setItem("limo:saved", JSON.stringify(next))
    } catch {
      /* Session only. */
    }
  }
  return { category, setCategory, list, setList, saved, onlySaved, setOnlySaved, items, bookmark }
}
type GalleryState = ReturnType<typeof useGallery>

function ExampleCard({ item, g }: { item: Entry; g: GalleryState }) {
  const saved = g.saved.includes(item.id)
  return (
    <motion.article
      layout="position"
      transition={{ type: "spring", stiffness: 400, damping: 34 }}
      className="example"
    >
      {!g.list && (
        <div className="stage">
          <Preview item={item} />
          <a
            href={item.url}
            aria-label={"Expand " + item.title}
            className="micro expand"
            title="Open preview"
          >
            <Maximize2 size={15} />
          </a>
        </div>
      )}
      <div className="caption">
        <a href={item.url}>{item.title}</a>
        {g.list && <small>{item.category}</small>}
        <CodeLink item={item} />
        <button
          className="micro"
          title={saved ? "Remove bookmark" : "Bookmark"}
          aria-label={"Bookmark " + item.title}
          aria-pressed={saved}
          onClick={() => g.bookmark(item.id)}
        >
          <Bookmark size={16} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
    </motion.article>
  )
}
export function Gallery({ theme, g }: { theme: ThemeSettings; g: GalleryState }) {
  return (
    <main className="page gallery">
      <div className="intro">
        <div>
          <h1>Components</h1>
          <p className="subtitle">Open-source React components, from everyday controls to AI workflows.</p>
        </div>
        <Wave />
      </div>
      <div className="filters">
        <nav aria-label="Filter components">
          {categories.map((name) => (
            <button
              className="site-btn filter"
              key={name}
              aria-pressed={g.category === name}
              onClick={() => g.setCategory(name)}
            >
              {name}
              {name === "All" && <span>{catalog.length}</span>}
            </button>
          ))}
        </nav>
        <div className="filter-actions">
          <Customize theme={theme} />
          <button
            className="micro"
            aria-pressed={g.onlySaved}
            aria-label="Show bookmarks"
            title="Bookmarks"
            onClick={() => g.setOnlySaved(!g.onlySaved)}
          >
            <Bookmark fill={g.onlySaved ? "currentColor" : "none"} size={17} />
          </button>
          <div className="view-switch">
            <button
              aria-label="Grid view"
              className="micro"
              aria-pressed={!g.list}
              onClick={() => g.setList(false)}
            >
              <Grid2x2 size={16} />
            </button>
            <button
              aria-label="List view"
              className="micro"
              aria-pressed={g.list}
              onClick={() => g.setList(true)}
            >
              <List size={18} />
            </button>
          </div>
        </div>
      </div>
      <div className={g.list ? "list" : "grid"}>
        {g.items.map((item) => (
          <ExampleCard item={item} g={g} key={item.id} />
        ))}
      </div>
      {!g.items.length && (
        <div className="empty">
          <Bookmark />
          <h2>No bookmarks here yet</h2>
          <p>Use the bookmark beside a component to save it here.</p>
          <Button
            onClick={() => {
              g.setCategory("All")
              g.setOnlySaved(false)
            }}
          >
            Browse all components
          </Button>
        </div>
      )}
    </main>
  )
}

export function Detail({ item, code, theme }: { item: Entry; code: boolean; theme: ThemeSettings }) {
  const [key, setKey] = useState(0)
  return (
    <main className="page inner-page detail">
      <a href="#/components" className="back">
        <ArrowLeft size={15} /> Components
      </a>
      <h1>{item.title}</h1>
      <p className="subtitle">{item.description}</p>
      <div className="detail-controls">
        <a href={item.url} className="site-btn filter" aria-current={!code ? "page" : undefined}>
          Preview
        </a>
        <a href={item.url + "/code"} className="site-btn filter" aria-current={code ? "page" : undefined}>
          <CodeXml size={16} />
          Code
        </a>
        <div className="spacer" />
        {!code && (
          <>
            <button
              className="micro"
              title="Reset preview"
              aria-label="Reset preview"
              onClick={() => setKey((k) => k + 1)}
            >
              <RotateCcw size={16} />
            </button>
            <Customize theme={theme} />
          </>
        )}
      </div>
      {code ? (
        <CodeBlock label={item.id + ".tsx"} text={item.code} />
      ) : (
        <div className="stage detail-stage">
          <Preview key={key} item={item} />
        </div>
      )}
      <div className="api">
        <h2>
          <Braces size={20} /> Props
        </h2>
        <div>
          {item.props.split(", ").map((p) => (
            <code key={p}>{p}</code>
          ))}
        </div>
      </div>
      <p>
        See the <a href="#/docs">installation guide</a> for setup. Import{" "}
        <code>{item.id === "Toast" ? "ToastProvider, useToast" : item.id}</code> from{" "}
        <code>@limo-ui/react</code>.
      </p>
      {item.code.includes("./photos/") && (
        <p>This example uses demo photos. Replace the image paths with your own assets.</p>
      )}
    </main>
  )
}
