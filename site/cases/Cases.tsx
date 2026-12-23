import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type RefObject,
} from "react"
import { ArrowLeft, ChevronDown, ChevronsUpDown, Code2, Moon, Sun, WrapText } from "lucide-react"
import { Button, Drawer } from "@limo-ui/react"
import { CodeText, CopyButton } from "../CodeBlock"
import { available, type Implementation } from "./registry"
import { ComponentLinks } from "./ComponentLinks"
import { featuredCopy } from "./projects"
import type { DirectoryProps } from "./Directory"

type CaseEntry = (typeof available)[number]
const Directory = lazy(() =>
  import("./Directory").catch(() => ({
    default: ({ locale = "en" }: DirectoryProps) => (
      <main className="page">
        <h1>{featuredCopy[locale].cases}</h1>
        <p role="alert">{featuredCopy[locale].failed}</p>
        <Button onClick={() => location.reload()}>{featuredCopy[locale].reload}</Button>
      </main>
    ),
  })),
)

export function Cases(props: DirectoryProps) {
  return (
    <Suspense
      fallback={
        <main className="page">
          <p role="status">{featuredCopy[props.locale ?? "en"].loading}</p>
        </main>
      }
    >
      <Directory {...props} />
    </Suspense>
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
  if (text === null) return <p role="alert">Could not load {file.path}. Reopen Source to retry.</p>
  if (text === undefined) return <p role="status">Loading {file.path}…</p>
  return (
    <>
      <div className="case-tools">
        <button aria-pressed={wrap} aria-label="Wrap lines" title="Wrap lines" onClick={onWrap}>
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
  const [expanded, setExpanded] = useState(false)
  return (
    <nav className="case-references" aria-label="Limo UI components">
      <button
        className="case-expand"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        <ChevronsUpDown size={14} aria-hidden />
        {expanded ? "Collapse" : "Expand"}
        <span className="limo-visually-hidden"> components</span>
      </button>
      <h3>
        Components <span>{components.length}</span>
      </h3>
      <p>Docs open in a new tab.</p>
      <ComponentLinks ids={components} newTab />
    </nav>
  )
}

function CaseSource({ files, components }: Implementation) {
  const positions = useRef<ReadingPositions>({})
  const [index, setIndex] = useState(0)
  const [wrap, setWrap] = useState(true)
  const select = useRef<HTMLSelectElement>(null)
  const file = files[index]
  return (
    <Drawer
      className="case-source"
      initialFocus={select}
      title="Source code"
      trigger={
        <button className="site-btn">
          <Code2 size={15} /> Source
        </button>
      }
    >
      <div className="case-reader">
        <div className="case-editor">
          <div className="case-file" dir="ltr">
            <select
              ref={select}
              aria-label="Source file"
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
  const [view, setView] = useState<{ View: ComponentType } | null>()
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
        Loading {name}…
      </div>
    )
  if (view === null)
    return (
      <div className="case-message">
        <span role="alert">Could not load {name}.</span>
        <Button variant="secondary" onClick={() => location.reload()}>
          Reload page
        </Button>
      </div>
    )
  return <view.View />
}

export function CaseWorkspace({
  entry,
  theme,
}: {
  entry: CaseEntry
  theme: { dark: boolean; toggle: () => void }
}) {
  const Title = entry.id === "chatgpt" ? "span" : "h1"
  return (
    <div className="case-workspace">
      <header className="case-toolbar">
        <a href="#/cases" aria-label="Cases">
          <ArrowLeft size={15} /> <span>Cases</span>
        </a>
        <Title>{entry.name}</Title>
        <button
          className="micro"
          aria-label={"Switch to " + (theme.dark ? "light" : "dark") + " theme"}
          onClick={theme.toggle}
        >
          {theme.dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <CaseSource {...entry} />
      </header>
      <main aria-label={entry.name}>
        <WorkspaceContent name={entry.name} loadView={entry.loadView} />
      </main>
    </div>
  )
}
