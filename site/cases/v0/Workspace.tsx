import { ArtifactPanel, ArtifactVersionHistory, Button, type ArtifactRecord } from "@limo-ui/react"
import { ArrowRight, FileCode2 } from "lucide-react"
import { useState } from "react"
import { Dashboard } from "./Dashboard"
import { type Builder } from "./builder"
import { changes, type Revision } from "./model"

const sources = import.meta.glob<string>(["./Dashboard.tsx", "./dashboard.css", "./model.ts"], {
  query: "?raw",
  import: "default",
  eager: true,
})

export function Files({
  shown,
  file,
  choose,
}: {
  shown: Revision
  file: string
  choose: (name: string) => void
}) {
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
      <ArtifactPanel
        label="Project files"
        value={file}
        onValueChange={choose}
        artifacts={files.map((item) => ({ ...item, filename: item.title }))}
      />
    </div>
  )
}

function Compare({ base, shown }: { base: Revision; shown: Revision }) {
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
      <div className="vb-pair">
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
      <ArtifactVersionHistory
        label="Version history"
        currentId={latest.id}
        value={shown.id}
        versions={[...versions].reverse().map((item) => ({
          id: item.id,
          title: item.id,
          timestamp: item.base ? "From " + item.base : "Original",
          body: (
            <div className="vb-description">
              <strong>{item.prompt}</strong>
              <p>{item.summary}</p>
            </div>
          ),
        }))}
        onValueChange={select}
        onRestore={build ? undefined : restore}
      />
      {build && <p>Finish or discard the request in chat to restore a version.</p>}
      <div className="vb-compare vb-row">
        <label>
          Compare{" "}
          <select value={base.id} aria-label="Compare from" onChange={(e) => setAgainst(e.target.value)}>
            {others.map((item) => (
              <option key={item.id}>{item.id}</option>
            ))}
          </select>
        </label>
        <ArrowRight size={15} /> {shown.id}
      </div>
      <Compare base={base} shown={shown} />
      <Button variant="secondary" size="sm" onClick={() => select(base.id)}>
        Inspect {base.id}
      </Button>
    </div>
  )
}
