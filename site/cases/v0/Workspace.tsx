import {
  ArtifactPanel,
  ArtifactVersionHistory,
  Button,
  FileTree,
  Dialog,
  Field,
  Segmented,
  Textarea,
  type ArtifactRecord,
} from "@limo-ui/react"
import { ArrowRight, FileCode2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Dashboard } from "./Dashboard"
import { type Builder } from "./builder"
import { changes, parseDesign, type Revision } from "./model"

const sources = import.meta.glob<string>(["./Dashboard.tsx", "./dashboard.css", "./model.ts"], {
  query: "?raw",
  import: "default",
})

function EditDesign({ state }: { state: Builder }) {
  const [open, setOpen] = useState(false)
  const [text, write] = useState("")
  const [error, report] = useState("")
  function save() {
    const next = parseDesign(text)
    if (typeof next === "string") return report(next)
    if (!changes(state.shown.design, next).length)
      return report("Change at least one field to create a version.")
    state.save(next)
    setOpen(false)
  }
  return (
    <Dialog
      title={"Edit design.json · " + state.shown.id}
      open={open}
      onOpenChange={(value) => {
        if (value) {
          write(JSON.stringify(state.shown.design, null, 2))
          report("")
        }
        setOpen(value)
      }}
      trigger={
        <Button size="sm" variant="secondary" disabled={!!state.build}>
          Edit design
        </Button>
      }
    >
      <div className="vb-edit">
        <Field label="Design JSON">
          <Textarea
            rows={10}
            value={text}
            spellCheck={false}
            onValueChange={(value) => {
              write(value)
              report("")
            }}
            aria-invalid={!!error}
          />
        </Field>
        {error ? (
          <p role="alert">{error}</p>
        ) : (
          <p>
            Choose blue, teal, orange or violet, line or bars, and 7, 14 or 30 days. Save as a new version.
          </p>
        )}
        <div className="vb-row">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={save}>Save version</Button>
        </div>
      </div>
    </Dialog>
  )
}

// Share the site's lazy raw modules. Discard late results after navigation.
function useSources(file: string) {
  const [loaded, setLoaded] = useState<Record<string, string | null>>({})
  const path = "./" + file
  const content = loaded[path]
  useEffect(() => {
    const read = sources[path]
    if (!read || content !== undefined) return
    let active = true
    function settle(value: string | null) {
      if (active) setLoaded((previous) => ({ ...previous, [path]: value }))
    }
    read().then(settle, () => settle(null))
    return () => {
      active = false
    }
  }, [path, content])
  const files = Object.keys(sources).map((key): ArtifactRecord => {
    const name = key.slice(2)
    const value = loaded[key]
    const meta = { id: name, title: name }
    return typeof value === "string"
      ? { ...meta, kind: "code", language: name.split(".").pop()?.toUpperCase(), content: value }
      : {
          ...meta,
          kind: "text",
          content: value === null ? "Could not load " + name : "Loading " + name + "…",
        }
  })
  return { files, failed: content === null }
}

export function Files({
  state,
  file,
  choose,
}: {
  state: Builder
  file: string
  choose: (name: string) => void
}) {
  const { shown, versions } = state
  const base = versions.find((item) => item.id === shown.base)
  const source = useSources(file)
  const files: ArtifactRecord[] = [
    {
      id: "design.json",
      title: "design.json",
      kind: "code",
      language: "JSON",
      content: JSON.stringify(shown.design, null, 2),
    },
    ...source.files,
  ]
  return (
    <div className="vb-files">
      <h3 className="vb-row">
        <FileCode2 size={17} />
        Project files · {shown.id}
      </h3>
      <p>The preview passes design.json to Dashboard. Filters in the running app are temporary.</p>
      <div className="vb-browser">
        <FileTree
          label="Source files"
          entries={files.map((item) => ({ kind: "file", name: item.title, id: item.id }))}
          selectedId={file}
          onSelectedChange={choose}
        />
        <div className="vb-document">
          <ArtifactPanel
            label="Project files"
            value={file}
            onValueChange={choose}
            artifacts={files.map((item) => ({ ...item, filename: item.title }))}
          />
          {source.failed && (
            <p role="alert">
              File unavailable. Your versions are intact. Select design.json to keep editing.
            </p>
          )}
          {file === "design.json" && (
            <>
              <div className="vb-row vb-edit-row">
                <strong>{base ? "Changes from " + base.id : "Initial design"}</strong>
                <EditDesign state={state} />
              </div>
              {base && <Differences base={base} shown={shown} />}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Differences({ base, shown }: { base: Revision; shown: Revision }) {
  const differences = changes(base.design, shown.design)
  return (
    <>
      <div className="vb-diff">
        {differences.length ? (
          differences.map(({ label, before, after }) => (
            <div key={label}>
              <strong>{label}</strong>
              <span data-accent={label === "Accent" ? base.design.accent : undefined}>{before}</span>
              <ArrowRight size={14} aria-label="to" />
              <b data-accent={label === "Accent" ? shown.design.accent : undefined}>{after}</b>
            </div>
          ))
        ) : (
          <p>Both versions have the same design.</p>
        )}
      </div>
    </>
  )
}
function Compare({ base, shown }: { base: Revision; shown: Revision }) {
  const [reset, refresh] = useState(0)
  const [side, setSide] = useState("after")
  const activePreview = useRef<HTMLDivElement>(null)
  const selected = side === "before" ? base : shown
  return (
    <>
      <div className="vb-row vb-reset">
        Filters are temporary.
        <Button size="sm" variant="ghost" onClick={() => refresh(reset + 1)}>
          Reset filters
        </Button>
      </div>
      <Segmented
        className="vb-sides"
        aria-label="Comparison preview"
        value={side}
        onValueChange={setSide}
        onBlur={({ currentTarget, relatedTarget }) => {
          // The narrow switch disappears when both previews fit side by side.
          if (!relatedTarget && !currentTarget.offsetHeight) activePreview.current?.focus()
        }}
        options={[
          { value: "before", label: "Before " + base.id },
          { value: "after", label: "After " + shown.id },
        ]}
      />
      <div className="vb-pair" key={reset} data-side={side}>
        {[base, shown].map((item) => (
          <div key={item.id}>
            <h4>
              {item.id} · {item.design.title}
            </h4>
            <div
              ref={item === selected ? activePreview : undefined}
              className="vb-sample"
              tabIndex={0}
              role="region"
              aria-label={"Compare " + item.id}
              onFocusCapture={() => setSide(item === base ? "before" : "after")}
            >
              <Dashboard design={item.design} />
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

export function History({ state, restore }: { state: Builder; restore: () => void }) {
  const { versions, latest, shown, select, build } = state
  const [against, setAgainst] = useState("")
  const others = versions.filter((v) => v !== shown)
  const base = others.find((v) => v.id === against) ?? others.at(-1)!
  return (
    <div className="vb-history">
      <h3>Version history</h3>
      <div className="vb-revisions">
        <div>
          <ArtifactVersionHistory
            label="Version history"
            currentId={latest.id}
            value={shown.id}
            versions={[...versions].reverse().map((item) => ({
              id: item.id,
              title: item === latest ? item.id + " · Current" : item.id,
              timestamp: "",
              body: (
                <div className="vb-description">
                  <strong>
                    {item.base ? "From " + item.base + " · " : "Original · "}
                    {item.prompt}
                  </strong>
                  <p>{item.summary}</p>
                </div>
              ),
            }))}
            onValueChange={select}
            onRestore={build ? undefined : restore}
          />
          {build && <p>Finish or discard the request in chat to restore a version.</p>}
        </div>
        <div>
          <div className="vb-compare vb-row">
            <label>
              Compare{" "}
              <select
                value={base.id}
                aria-label="Compare from"
                onChange={(e) => setAgainst(e.target.value)}
              >
                {others.map((item) => (
                  <option key={item.id}>{item.id}</option>
                ))}
              </select>
            </label>
            <ArrowRight size={15} /> {shown.id}
          </div>
          <Differences base={base} shown={shown} />
        </div>
      </div>
      <Compare key={base.id + shown.id} base={base} shown={shown} />
      <Button variant="secondary" size="sm" onClick={() => select(base.id)}>
        Inspect {base.id}
      </Button>
    </div>
  )
}
