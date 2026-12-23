import { useEffect, useState } from "react"
import { ArrowLeft, ArrowUpRight, Code2, Moon, Sun } from "lucide-react"
import { Drawer } from "@limo-ui/react"
import { catalog } from "../catalog"
import { CodeBlock } from "../CodeBlock"
import { available, priorities, projects, type Implementation, type Project } from "./registry"
import { Illustration } from "./Illustration"

function ComponentLinks({ ids, newTab = false }: { ids: readonly string[]; newTab?: boolean }) {
  return (
    <div className="case-links">
      {ids.map((id) => {
        const item = catalog.find((entry) => entry.id === id)
        if (!item) throw new Error("Unknown case component: " + id)
        return (
          <a key={id} href={item.url} target={newTab ? "_blank" : undefined} rel={newTab ? "noopener" : undefined}>
            {item.title}
            <ArrowUpRight size={13} aria-hidden />
          </a>
        )
      })}
    </div>
  )
}

function CaseCard({ project }: { project: Project }) {
  const ready = available.find((entry) => entry.id === project.id)
  return (
    <article className="case-card">
      <Illustration id={project.id} />
      <div className="case-copy">
        <div className="case-meta">
          {project.category}
          {!ready && <span>In progress</span>}
        </div>
        <h2>
          {ready ? (
            <a href={ready.url}>
              {project.name}
              <ArrowUpRight size={20} aria-hidden />
            </a>
          ) : (
            project.name
          )}
        </h2>
        <p>{project.summary}</p>
        <ComponentLinks ids={ready ? ready.components.slice(0, 2) : project.related} />
      </div>
    </article>
  )
}

export function Cases() {
  return (
    <main className="page cases">
      <section tabIndex={-1} id="case-collection" aria-labelledby="case-title">
        <p className="page-kicker">Product examples</p>
        <h1 id="case-title">Cases</h1>
        <p className="subtitle">
          Try three interactive workspaces built with Limo UI. All data and responses stay local.
        </p>
        <div className="case-grid">
          {projects.map((project) => (
            <CaseCard key={project.id} project={project} />
          ))}
        </div>
      </section>
      <section tabIndex={-1} id="case-roadmap" aria-labelledby="case-roadmap-title">
        <h2 id="case-roadmap-title">Case roadmap</h2>
        <p>Proposed next, ordered by how much of each workflow we can reuse and what it adds.</p>
        <ol>
          {priorities.map((item) => (
            <li key={item.name}>
              <div>
                <h3>{item.name}</h3>
                <p>{item.summary}</p>
              </div>
              <ComponentLinks ids={item.related} />
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}

function FileContent({ file }: { file: Implementation["files"][number] }) {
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
  if (text === null) return <p role="alert">Could not load {file.path}. Reopen Source to retry.</p>
  if (text === undefined) return <p role="status">Loading {file.path}…</p>
  return <CodeBlock label={file.path} text={text} />
}

function CaseSource({ files, components }: Implementation) {
  const [index, setIndex] = useState(0)
  const file = files[index]
  return (
    <Drawer
      className="case-source"
      title="Source code"
      trigger={
        <button className="site-btn">
          <Code2 size={16} /> Source
        </button>
      }
    >
      <h3>Limo UI components</h3>
      <p>Component references open in a new tab.</p>
      <ComponentLinks ids={components} newTab />
      {files.length > 1 && (
        <select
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
      )}
      <FileContent key={file.path} file={file} />
    </Drawer>
  )
}

export function CaseWorkspace({
  entry,
  theme,
}: {
  entry: (typeof available)[number]
  theme: { dark: boolean; toggle: () => void }
}) {
  const Title = entry.id === "chatgpt" ? "span" : "h1"
  return (
    <div className="case-workspace">
      <header className="case-toolbar">
        <a href="#/cases">
          <ArrowLeft size={16} /> Cases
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
        <entry.View />
      </main>
    </div>
  )
}
