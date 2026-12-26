import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react"
import { ArrowLeft, ChevronDown, ChevronsUpDown, Code2, Moon, Sun, WrapText } from "lucide-react"
import { Button, Drawer } from "@limo-ui/react"
import { LanguageControl, useLocale } from "../i18n"
import { usePanelTransition } from "../navigationMotion"
import { CodeText, CopyButton } from "../CodeBlock"
import type { available, Implementation, Project } from "./registry"
import { ComponentLinks } from "./ComponentLinks"
import type { CaseLocale } from "./projects"
import "./source.css"

type CaseEntry = (typeof available)[number]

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
          positions.current = {
            ...positions.current,
            [file.path]: { top, left },
          }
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

function WorkspaceContent({
  enter,
  name,
  implementation,
  locale,
}: {
  enter: boolean
  name: string
  implementation: Implementation | null | undefined
  locale: CaseLocale
}) {
  const { t } = useLocale()
  const [view, setView] = useState<{
    View: Awaited<ReturnType<Implementation["loadView"]>>
  } | null>()
  useEffect(() => {
    if (!implementation) return
    let current = true
    implementation.loadView().then(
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
  }, [implementation])

  const show = enter && !!view
  const main = usePanelTransition<HTMLElement>(
    show ? "ready" : "loading",
    "reveal",
    ":scope > .limo-reveal",
  )
  return (
    <main ref={main} aria-label={name}>
      {view ? (
        <view.View locale={locale} />
      ) : view === undefined && implementation !== null ? (
        <div className="case-message" role="status">
          {locale === "zh-CN" ? `正在加载 ${name}…` : `Loading ${name}…`}
        </div>
      ) : (
        <div className="case-message">
          <span role="alert">{locale === "zh-CN" ? `无法加载 ${name}。` : `Could not load ${name}.`}</span>
          <Button variant="secondary" onClick={() => location.reload()}>
            {t("Reload page")}
          </Button>
        </div>
      )}
      {show && <span className="limo-reveal" aria-hidden="true" />}
    </main>
  )
}

export function CaseWorkspace({
  enter = false,
  locale = "en",
  entry,
  theme,
}: {
  locale?: CaseLocale
  enter?: boolean
  entry: Project | CaseEntry
  theme: { dark: boolean; toggle: () => void }
}) {
  const { t } = useLocale()
  const [implementation, setImplementation] = useState<Implementation | null | undefined>(
    "loadView" in entry ? entry : undefined,
  )
  useEffect(() => {
    if ("loadView" in entry) return
    let current = true
    import("./registry").then(
      ({ available }) => {
        if (current) setImplementation(available.find((item) => item.id === entry.id) ?? null)
      },
      () => {
        if (current) setImplementation(null)
      },
    )
    return () => {
      current = false
    }
  }, [entry])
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
        {implementation ? (
          <CaseSource {...implementation} />
        ) : (
          <button className="site-btn" disabled>
            <Code2 size={15} /> {t("Source")}
          </button>
        )}
      </header>
      <WorkspaceContent enter={enter} locale={locale} name={entry.name} implementation={implementation} />
    </div>
  )
}
