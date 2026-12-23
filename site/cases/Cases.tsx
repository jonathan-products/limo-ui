import { useEffect, useLayoutEffect, useRef, useState, type ComponentType, type RefObject } from "react"
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronsUpDown,
  Code2,
  Moon,
  Sun,
  WrapText,
} from "lucide-react"
import { Button, Drawer } from "@limo-ui/react"
import { LanguageControl, useLocale, type Locale } from "../i18n"
import { catalog } from "../catalog"
import { CodeText, CopyButton } from "../CodeBlock"
import { available, caseGroups, priorities, type Implementation } from "./registry"
import { Illustration } from "./Illustration"

function ComponentLinks({ ids, newTab = false }: { ids: readonly string[]; newTab?: boolean }) {
  const { href } = useLocale()
  return (
    <div className="case-links">
      {ids.map((id) => {
        const item = catalog.find((entry) => entry.id === id)
        if (!item) throw new Error("Unknown case component: " + id)
        return (
          <a
            key={id}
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

type CaseEntry = (typeof available)[number]

function CaseCard({ project }: { project: CaseEntry }) {
  const { text } = useLocale()
  return (
    <article className="case-card">
      <Illustration id={project.id} />
      <div className="case-copy">
        <div className="case-meta">{text(project.category)}</div>
        <h3>
          <a id={"launch-" + project.id} href={project.url}>
            {project.name}
            <ArrowRight size={17} aria-hidden />
          </a>
        </h3>
        <p>{text(project.summary)}</p>
      </div>
      <ComponentLinks ids={project.components.slice(0, 2)} />
    </article>
  )
}

export function Cases({ returnTo }: { returnTo?: string }) {
  const { t, text } = useLocale()
  useEffect(() => {
    if (!returnTo) return
    const link = document.getElementById("launch-" + returnTo)
    link?.focus({ preventScroll: true })
    link?.scrollIntoView?.({ block: "center" })
  }, [returnTo])
  return (
    <main className="page cases">
      <h1>{t("Cases")}</h1>
      <p className="subtitle">{t("Local examples inspired by real products.")}</p>
      {caseGroups.map(({ id, title }) => (
        <section
          key={id}
          className="case-group"
          tabIndex={-1}
          id={"case-" + id}
          aria-labelledby={"group-" + id}
        >
          <h2 id={"group-" + id}>{text(title)}</h2>
          <div className="case-grid">
            {available
              .filter((project) => project.group === id)
              .map((project) => (
                <CaseCard key={project.id} project={project} />
              ))}
          </div>
        </section>
      ))}
      <section tabIndex={-1} id="case-roadmap" aria-labelledby="case-roadmap-title">
        <h2 id="case-roadmap-title">{t("Case roadmap")}</h2>
        <p>{t("Planned examples, ranked by component reuse and the new workflows they introduce.")}</p>
        <ol>
          {priorities.map((item) => (
            <li key={item.name}>
              <div>
                <h3>{item.name}</h3>
                <p>{text(item.summary)}</p>
              </div>
              <ComponentLinks ids={item.related} />
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}

type ReadingPositions = Record<string, { top: number; left: number }>

function FileContent({
  file,
  wrap,
  onWrap,
  positions,
}: {
  positions: RefObject<ReadingPositions>
  file: Implementation["files"][number]
  wrap: boolean
  onWrap: () => void
}) {
  const { t, locale } = useLocale()
  const [text, setText] = useState<string | null>()
  useEffect(() => {
    let active = true
    file.load().then(
      (source) => {
        if (active) setText(source)
      },
      () => {
        if (active) setText(null)
      },
    )
    return () => {
      active = false
    }
  }, [file])
  const code = useRef<HTMLPreElement>(null)
  useLayoutEffect(() => {
    const node = code.current
    if (!node) return
    const saved = positions.current[file.path]
    if (saved) {
      node.scrollTop = saved.top
      node.scrollLeft = saved.left
    }
  }, [file, text, positions])
  if (text === null)
    return (
      <p role="alert">
        {locale === "zh-CN"
          ? `无法加载 ${file.path}，请重新打开源码重试。`
          : `Could not load ${file.path}. Reopen Source to retry.`}
      </p>
    )
  if (text === undefined)
    return <p role="status">{locale === "zh-CN" ? `正在加载 ${file.path}…` : `Loading ${file.path}…`}</p>
  return (
    <>
      <div className="case-tools">
        <button aria-pressed={wrap} aria-label={t("Wrap lines")} title={t("Wrap lines")} onClick={onWrap}>
          <WrapText size={16} />
        </button>
        <CopyButton text={text} />
      </div>
      <pre
        ref={code}
        onScroll={({ currentTarget }) => {
          const { scrollTop: top, scrollLeft: left } = currentTarget
          positions.current = { ...positions.current, [file.path]: { top, left } }
        }}
        dir="ltr"
        lang="en"
        role="region"
        aria-label={file.path}
        tabIndex={0}
        data-wrap={wrap}
      >
        <CodeText text={text} />
      </pre>
    </>
  )
}

function References({ components }: Pick<Implementation, "components">) {
  const { t } = useLocale()
  const [expanded, setExpanded] = useState(false)
  return (
    <nav className="case-references" aria-label={t("Limo UI components")}>
      <button
        className="case-expand"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        <ChevronsUpDown size={14} aria-hidden />
        {t(expanded ? "Collapse" : "Expand")}
        <span className="limo-visually-hidden">{t(" components")}</span>
      </button>
      <h3>
        {t("Components")} <span>{components.length}</span>
      </h3>
      <p>{t("Docs open in a new tab.")}</p>
      <ComponentLinks ids={components} newTab />
    </nav>
  )
}

function CaseSource({ files, components }: Implementation) {
  const { t } = useLocale()
  const positions = useRef<ReadingPositions>({})
  const [index, setIndex] = useState(0)
  const [wrap, setWrap] = useState(true)
  const select = useRef<HTMLSelectElement>(null)
  const file = files[index]
  return (
    <Drawer
      className="case-source"
      initialFocus={select}
      title={t("Source code")}
      trigger={
        <button className="site-btn">
          <Code2 size={15} /> {t("Source")}
        </button>
      }
    >
      <div className="case-reader">
        <div className="case-editor">
          <div className="case-file" dir="ltr">
            <select
              ref={select}
              aria-label={t("Source file")}
              value={index}
              onChange={(event) => setIndex(event.target.selectedIndex)}
            >
              {files.map(({ path }, i) => (
                <option key={path} value={i}>
                  {path}
                </option>
              ))}
            </select>
            <ChevronDown size={14} aria-hidden />
          </div>
          <FileContent
            positions={positions}
            key={file.path}
            file={file}
            wrap={wrap}
            onWrap={() => setWrap((value) => !value)}
          />
        </div>
        <References components={components} />
      </div>
    </Drawer>
  )
}

function WorkspaceContent({ name, loadView }: Pick<CaseEntry, "name" | "loadView">) {
  const { t, locale } = useLocale()
  const [view, setView] = useState<{ View: ComponentType<{ locale?: Locale }> } | null>()
  useEffect(() => {
    let current = true
    loadView().then(
      (View) => {
        if (current) setView({ View })
      },
      () => {
        if (current) setView(null)
      },
    )
    return () => {
      current = false
    }
  }, [loadView])

  if (view === undefined)
    return (
      <div className="case-message" role="status">
        {locale === "zh-CN" ? `正在加载 ${name}…` : `Loading ${name}…`}
      </div>
    )
  if (view === null)
    return (
      <div className="case-message">
        <span role="alert">{locale === "zh-CN" ? `无法加载 ${name}。` : `Could not load ${name}.`}</span>
        <Button variant="secondary" onClick={() => location.reload()}>
          {t("Reload page")}
        </Button>
      </div>
    )
  return <view.View locale={locale} />
}

export function CaseWorkspace({
  entry,
  theme,
}: {
  entry: CaseEntry
  theme: { dark: boolean; toggle: () => void }
}) {
  const { t } = useLocale()
  const Title = entry.id === "chatgpt" ? "span" : "h1"
  return (
    <div className="case-workspace">
      <header className="case-toolbar">
        <a href="#/cases" aria-label={t("Cases")}>
          <ArrowLeft size={15} /> <span>{t("Cases")}</span>
        </a>
        <Title>{entry.name}</Title>
        <button
          className="micro"
          aria-label={t(theme.dark ? "Switch to light theme" : "Switch to dark theme")}
          onClick={theme.toggle}
        >
          {theme.dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <LanguageControl />
        <CaseSource {...entry} />
      </header>
      <main aria-label={entry.name}>
        <WorkspaceContent name={entry.name} loadView={entry.loadView} />
      </main>
    </div>
  )
}
