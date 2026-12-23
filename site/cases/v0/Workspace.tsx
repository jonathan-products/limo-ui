import {
  ArtifactPanel,
  ArtifactVersionHistory,
  Button,
  FileTree,
  Dialog,
  Field,
  Textarea,
  type ArtifactRecord,
} from "@limo-ui/react"
import { ArrowRight, FileCode2 } from "lucide-react"
import { useState } from "react"
import { Dashboard } from "./Dashboard"
import { type Builder } from "./builder"
import { changes, parseDesign, type Revision } from "./model"

const sources = import.meta.glob<string>(["./Dashboard.tsx", "./dashboard.css", "./model.ts"], {
  query: "?raw",
  import: "default",
  eager: true,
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
  const files: ArtifactRecord[] = [
    {
      id: "design.json",
      title: "design.json",
      kind: "code",
      language: "JSON",
      content: JSON.stringify(shown.design, null, 2),
    },
    ...Object.entries(sources).map(([path, content]) => {
      const name = path.slice(2)
      return {
        id: name,
        title: name,
        kind: "code" as const,
        language: name.split(".").pop()?.toUpperCase(),
        content,
      }
    }),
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
              <span>{before}</span>
              <ArrowRight size={14} aria-label="to" />
              <b>{after}</b>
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
  return (
    <>
      <div className="vb-row vb-reset">
        Filters are temporary.
        <Button size="sm" variant="ghost" onClick={() => refresh(reset + 1)}>
          Reset filters
        </Button>
      </div>
      <div className="vb-pair" key={base.id + shown.id + reset}>
        {[base, shown].map((item) => (
          <div key={item.id}>
            <h4>
              {item.id} · {item.design.title}
            </h4>
            <div className="vb-sample" tabIndex={0} role="region" aria-label={"Compare " + item.id}>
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
      <Compare base={base} shown={shown} />
      <Button variant="secondary" size="sm" onClick={() => select(base.id)}>
        Inspect {base.id}
      </Button>
    </div>
  )
}
