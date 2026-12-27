import { useLocale } from "./i18n"
import { AdaptiveHeight } from "../src/AdaptiveHeight"
import { motion } from "motion/react"
import { useRef, useState } from "react"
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
import { catalog, categories, type Category, type Entry } from "./catalog"
import { CodeBlock, CopyButton } from "./CodeBlock"
import { PromptBlock } from "./PromptBlock"
import { componentPrompt } from "./prompts"
import { Editor, type ThemeSettings } from "./theme"
import { Preview } from "./Preview"
import { usePanelTransition } from "./navigationMotion"
import { PreviewWidth } from "./PreviewWidth"
import ScaledPreview from "./ScaledPreview"
export { Preview } from "./Preview"

function Customize({ theme }: { theme: ThemeSettings }) {
  const { t } = useLocale()
  return (
    <Drawer
      title={t("Customize")}
      description={t("Changes apply across all previews.")}
      trigger={
        <button className="site-btn customize">
          <SlidersHorizontal size={16} />
          {t("Customize")}
        </button>
      }
    >
      <Editor theme={theme} />
      <div className="custom-actions">
        <CopyButton text={theme.css} label={t("Copy CSS")} />
        <a href="#/tokens">
          {t("Design tokens")} <ArrowUpRight size={15} />
        </a>
      </div>
    </Drawer>
  )
}

function CodeLink({ item }: { item: Entry }) {
  const { t, locale } = useLocale()
  return (
    <a
      href={item.url + "/code"}
      className="micro"
      aria-label={locale === "zh-CN" ? `查看 ${item.title} 的代码` : "View " + item.title + " code"}
      title={t("View code")}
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
  const { t, text, locale } = useLocale()
  const saved = g.saved.includes(item.id)
  return (
    <motion.article
      layout="position"
      transition={{ type: "spring", stiffness: 400, damping: 34 }}
      className="example"
    >
      {!g.list && (
        <div className="stage">
          <div className="card-tools">
            <button
              className="micro"
              title={t(saved ? "Remove bookmark" : "Bookmark")}
              aria-label={locale === "zh-CN" ? `收藏 ${item.title}` : "Bookmark " + item.title}
              aria-pressed={saved}
              onClick={() => g.bookmark(item.id)}
            >
              <Bookmark size={16} fill={saved ? "currentColor" : "none"} />
            </button>
            <CodeLink item={item} />
          </div>
          <ScaledPreview item={item} defer />
          <a
            href={item.url}
            aria-label={locale === "zh-CN" ? `展开 ${item.title}` : "Expand " + item.title}
            className="micro expand"
            title={t("Open preview")}
          >
            <Maximize2 size={15} />
          </a>
        </div>
      )}
      <div className="caption">
        <div className="caption-text">
          <a href={item.url}>{item.title}</a>
          {!g.list && <p>{text(item.description)}</p>}
        </div>
        {g.list && <small>{text(item.category)}</small>}
        {g.list && (
          <>
            <CodeLink item={item} />
            <button
              className="micro"
              title={t(saved ? "Remove bookmark" : "Bookmark")}
              aria-label={locale === "zh-CN" ? `收藏 ${item.title}` : "Bookmark " + item.title}
              aria-pressed={saved}
              onClick={() => g.bookmark(item.id)}
            >
              <Bookmark size={16} fill={saved ? "currentColor" : "none"} />
            </button>
          </>
        )}
      </div>
    </motion.article>
  )
}
export function Gallery({ theme, g }: { theme: ThemeSettings; g: GalleryState }) {
  const { t, text } = useLocale()
  const collection = usePanelTransition<HTMLElement>(
    [g.category, g.list, g.onlySaved, !g.items.length].join("/"),
    "filter",
    ":scope > .site-panel:not(:empty)",
  )
  return (
    <main ref={collection} className="page gallery">
      <div className="intro">
        <div>
          <p className="library-eyebrow">{t("Library")}</p>
          <h1>{t("Components")}</h1>
          <p className="subtitle">
            {t("Open-source React components, from everyday controls to AI workflows.")}
          </p>
        </div>
      </div>
      <div className="filters">
        <nav aria-label={t("Filter components")}>
          {categories.map((name) => (
            <button
              className="site-btn filter"
              key={text(name)}
              aria-pressed={g.category === name}
              onClick={() => g.setCategory(name)}
            >
              {text(name)}
              {name === "All" && <span>{catalog.length}</span>}
            </button>
          ))}
        </nav>
        <div className="filter-actions">
          <Customize theme={theme} />
          <button
            className="micro"
            aria-pressed={g.onlySaved}
            aria-label={t("Show bookmarks")}
            title={t("Bookmarks")}
            onClick={() => g.setOnlySaved(!g.onlySaved)}
          >
            <Bookmark fill={g.onlySaved ? "currentColor" : "none"} size={17} />
          </button>
          <div className="view-switch">
            <button
              aria-label={t("Grid view")}
              className="micro"
              aria-pressed={!g.list}
              onClick={() => g.setList(false)}
            >
              <Grid2x2 size={16} />
            </button>
            <button
              aria-label={t("List view")}
              className="micro"
              aria-pressed={g.list}
              onClick={() => g.setList(true)}
            >
              <List size={18} />
            </button>
          </div>
        </div>
      </div>
      <div className={g.list ? "list site-panel" : "grid site-panel"}>
        {g.items.map((item) => (
          <ExampleCard item={item} g={g} key={item.id} />
        ))}
      </div>
      {!g.items.length && (
        <div className="empty site-panel">
          <Bookmark />
          <h2>{t("No bookmarks here yet")}</h2>
          <p>{t("Use the bookmark beside a component to save it here.")}</p>
          <Button
            onClick={() => {
              g.setCategory("All")
              g.setOnlySaved(false)
            }}
          >
            {t("Browse all components")}
          </Button>
        </div>
      )}
    </main>
  )
}

const detailTabs = [
  { route: "", label: "Preview" },
  { route: "/prompt", label: "Prompt" },
  { route: "/code", label: "Code Example" },
]

export function Detail({ item, tab, theme }: { item: Entry; tab?: string; theme: ThemeSettings }) {
  const { t, text, locale } = useLocale()
  const [key, setKey] = useState(0)
  const stage = useRef<HTMLDivElement>(null)
  const preview = tab !== "code" && tab !== "prompt"
  const active = preview ? "" : "/" + tab
  const panel = usePanelTransition<HTMLElement>(
    detailTabs.findIndex(({ route }) => route === active),
    "step",
    ":scope > .detail-panel > .limo-natural",
  )
  return (
    <main ref={panel} className="page inner-page detail">
      <a href="#/components" className="back">
        <ArrowLeft size={15} /> {t("Components")}
      </a>
      <p className="page-kicker">{t("Component")}</p>
      <h1>{item.title}</h1>
      <p className="subtitle">{text(item.description)}</p>
      <div className="detail-controls">
        <nav className="page-tabs" aria-label={t("Component views")}>
          {detailTabs.map(({ route, label }) => (
            <a
              key={route}
              href={item.url + route}
              className="site-btn filter"
              aria-current={route === active ? "page" : undefined}
            >
              {text(label)}
            </a>
          ))}
        </nav>
        {preview && (
          <div className="preview-actions">
            <PreviewWidth key={key} stage={stage} />
            <button
              className="micro"
              title={t("Reset preview")}
              aria-label={t("Reset preview")}
              onClick={() => setKey((k) => k + 1)}
            >
              <RotateCcw size={16} />
            </button>
            <Customize theme={theme} />
          </div>
        )}
      </div>
      <AdaptiveHeight className="detail-panel">
        {tab === "code" ? (
          <section>
            <h2>{t("Code Example")}</h2>
            <CodeBlock label={item.id + ".tsx"} text={item.code} />
            <p className="example-note">
              {locale === "zh-CN" ? (
                <>
                  在应用入口处加载一次 <code>@limo-ui/react/styles.css</code>。
                </>
              ) : (
                <>
                  Load <code>@limo-ui/react/styles.css</code> once at your app’s entry point.
                </>
              )}
              {item.code.includes('from "lucide-react"') && (
                <>
                  {" "}
                  {locale === "zh-CN" ? (
                    <>
                      此示例还从 <code>lucide-react</code> 导入图标。
                    </>
                  ) : (
                    <>
                      This example also imports icons from <code>lucide-react</code>.
                    </>
                  )}
                </>
              )}
              {item.code.includes("./photos/") &&
                (locale === "zh-CN"
                  ? " 请使用自己的资源替换示例图片路径。"
                  : " Replace the demo image paths with your own assets.")}
            </p>
          </section>
        ) : tab === "prompt" ? (
          <section>
            <h2>{t("Prompt")}</h2>
            <PromptBlock text={componentPrompt(item)} />
          </section>
        ) : (
          <div className="stage detail-stage" ref={stage}>
            <Preview key={key} item={item} />
          </div>
        )}
      </AdaptiveHeight>
      <div className="api">
        <h2>
          <Braces size={20} /> {t("Props")}
        </h2>
        <div>
          {item.props.split(", ").map((p) => (
            <code key={p}>{p}</code>
          ))}
        </div>
      </div>
      <p>
        {locale === "zh-CN" ? (
          <>
            参阅 <a href="#/docs/installation">安装指南</a> 完成设置，然后从 <code>@limo-ui/react</code>{" "}
            导入 <code>{item.id === "Toast" ? "ToastProvider, useToast" : item.id}</code>。
          </>
        ) : (
          <>
            See the <a href="#/docs/installation">installation guide</a> for setup. Import{" "}
            <code>{item.id === "Toast" ? "ToastProvider, useToast" : item.id}</code> from{" "}
            <code>@limo-ui/react</code>.
          </>
        )}
      </p>
    </main>
  )
}
