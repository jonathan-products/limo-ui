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
import { useV0 } from "./locale"
import { Dashboard } from "./Dashboard"
import { type Builder } from "./builder"
import { changes, parseDesign, type Revision } from "./model"

const sources = import.meta.glob<string>(["./Dashboard.tsx", "./dashboard.css", "./model.ts"], {
  query: "?raw",
  import: "default",
})

function EditDesign({ state }: { state: Builder }) {
  const { t, display, locale } = useV0()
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
      title={(locale === "zh-CN" ? "编辑 design.json · " : "Edit design.json · ") + state.shown.id}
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
          {t("Edit design")}
        </Button>
      }
    >
      <div className="vb-edit">
        <Field label={t("Design JSON")}>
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
          <p role="alert">{display(error)}</p>
        ) : (
          <p>
            {t(
              "Choose blue, teal, orange or violet, line or bars, and 7, 14 or 30 days. Save as a new version.",
            )}
          </p>
        )}
        <div className="vb-row">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            {t("Cancel")}
          </Button>
          <Button onClick={save}>{t("Save version")}</Button>
        </div>
      </div>
    </Dialog>
  )
}

// Share the site's lazy raw modules. Discard late results after navigation.
function useSources(file: string) {
  const { locale } = useV0()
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
          content:
            value === null
              ? (locale === "zh-CN" ? "无法加载 " : "Could not load ") + name
              : (locale === "zh-CN" ? "正在加载 " : "Loading ") + name + "…",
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
  const { t, locale } = useV0()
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
        {t("Project files")} · {shown.id}
      </h3>
      <p>{t("The preview passes design.json to Dashboard. Filters in the running app are temporary.")}</p>
      <div className="vb-browser">
        <FileTree
          label={t("Source files")}
          typeLabels={locale === "zh-CN" ? { file: "文件", directory: "文件夹" } : undefined}
          entries={files.map((item) => ({ kind: "file", name: item.title, id: item.id }))}
          selectedId={file}
          onSelectedChange={choose}
        />
        <div className="vb-document">
          <ArtifactPanel
            label={t("Project files")}
            value={file}
            onValueChange={choose}
            artifacts={files.map((item) => ({ ...item, filename: item.title }))}
          />
          {source.failed && (
            <p role="alert">
              {t("File unavailable. Your versions are intact. Select design.json to keep editing.")}
            </p>
          )}
          {file === "design.json" && (
            <>
              <div className="vb-row vb-edit-row">
                <strong>
                  {base ? (locale === "zh-CN" ? "基于 " : "Changes from ") + base.id : t("Initial design")}
                </strong>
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
  const { t, display, diffValue } = useV0()
  const differences = changes(base.design, shown.design)
  return (
    <>
      <div className="vb-diff">
        {differences.length ? (
          differences.map(({ label, before, after }) => (
            <div key={label}>
              <strong>{display(label)}</strong>
              <span data-accent={label === "Accent" ? base.design.accent : undefined}>
                {diffValue(label, before)}
              </span>
              <ArrowRight size={14} aria-label={t("to")} />
              <b data-accent={label === "Accent" ? shown.design.accent : undefined}>
                {diffValue(label, after)}
              </b>
            </div>
          ))
        ) : (
          <p>{t("Both versions have the same design.")}</p>
        )}
      </div>
    </>
  )
}
function Compare({ base, shown }: { base: Revision; shown: Revision }) {
  const { t, display } = useV0()
  const [reset, refresh] = useState(0)
  const [side, setSide] = useState("after")
  const activePreview = useRef<HTMLDivElement>(null)
  const selected = side === "before" ? base : shown
  return (
    <>
      <div className="vb-row vb-reset">
        {t("Filters are temporary.")}
        <Button size="sm" variant="ghost" onClick={() => refresh(reset + 1)}>
          {t("Reset filters")}
        </Button>
      </div>
      <Segmented
        className="vb-sides"
        aria-label={t("Comparison preview")}
        value={side}
        onValueChange={setSide}
        onBlur={({ currentTarget, relatedTarget }) => {
          // The narrow switch disappears when both previews fit side by side.
          if (!relatedTarget && !currentTarget.offsetHeight) activePreview.current?.focus()
        }}
        options={[
          { value: "before", label: t("Before") + " " + base.id },
          { value: "after", label: t("After") + " " + shown.id },
        ]}
      />
      <div className="vb-pair" key={reset} data-side={side}>
        {[base, shown].map((item) => (
          <div key={item.id}>
            <h4>
              {item.id} · {display(item.design.title)}
            </h4>
            <div
              ref={item === selected ? activePreview : undefined}
              className="vb-sample"
              tabIndex={0}
              role="region"
              aria-label={t("Compare") + " " + item.id}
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
  const { t, summary, locale } = useV0()
  const { versions, latest, shown, select, build } = state
  const [against, setAgainst] = useState("")
  const others = versions.filter((v) => v !== shown)
  const base = others.find((v) => v.id === against) ?? others.at(-1)!
  return (
    <div className="vb-history">
      <h3>{t("Version history")}</h3>
      <div className="vb-revisions">
        <div>
          <ArtifactVersionHistory
            label={t("Version history")}
            currentId={latest.id}
            value={shown.id}
            versions={[...versions].reverse().map((item) => ({
              id: item.id,
              title: item === latest ? item.id + " · " + t("Current") : item.id,
              timestamp: "",
              body: (
                <div className="vb-description">
                  <strong>
                    {item.base
                      ? (locale === "zh-CN" ? "基于 " : "From ") + item.base + " · "
                      : locale === "zh-CN"
                        ? "原始 · "
                        : "Original · "}
                    {summary(item.prompt)}
                  </strong>
                  <p>{summary(item.summary)}</p>
                </div>
              ),
            }))}
            onValueChange={select}
            onRestore={build ? undefined : restore}
          />
          {build && <p>{t("Finish or discard the request in chat to restore a version.")}</p>}
        </div>
        <div>
          <div className="vb-compare vb-row">
            <label>
              {t("Compare")}{" "}
              <select
                value={base.id}
                aria-label={t("Compare from")}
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
        {t("Inspect")} {base.id}
      </Button>
    </div>
  )
}
