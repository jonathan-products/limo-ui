import { useEffect, useReducer, useRef, useState } from "react"
import { Button, Drawer, KnowledgeBaseBrowser, Segmented } from "@limo-ui/react"
import {
  AlertTriangle,
  BookOpen,
  Boxes,
  ChevronRight,
  Database,
  Layers,
  PanelLeft,
  Plus,
  ScanSearch,
} from "lucide-react"
import { useLocale, type Locale } from "../../i18n"
import { words } from "./words"
import { ids } from "./indexing"
import { initial, reducer, type Control } from "./workspace"
import { Results } from "./Results"
import { Retrieval } from "./Retrieval"
import { Editor } from "./Editor"
import "./dify.css"
import "./responsive.css"

function Library({ state, t, dispatch }: Control) {
  const open = (id: string | null) => dispatch({ type: "open", id })
  const failed = state.docs.find((d) => d.failure || state.errors[d.id])
  const docs = state.docs.map((doc) => {
    const indexing = state.job?.input.id === doc.id
    const origin = ids.find((id) => id === doc.id)
    const status = indexing
      ? t.progress
      : doc.failure || state.errors[doc.id]
        ? t.failed
        : state.drafts[doc.id]
          ? t.draft
          : t.ready
    return {
      id: doc.id,
      title: doc.name,
      searchAliases: origin ? [words.en[origin], words["zh-CN"][origin]] : undefined,
      description:
        status +
        (doc.failure
          ? ""
          : " · " +
            doc.chunks.length +
            " " +
            (doc.chunks.length === 1 ? t.oneChunk : t.count) +
            " · v" +
            doc.revision),
    }
  })
  return (
    <div className="pf-library">
      <div className="pf-row pf-brand">
        <span>
          <Layers size={20} />
        </span>
        Pagefold
      </div>
      <div className="pf-book">
        <BookOpen size={17} />
        {t.title}
      </div>
      <Button variant="ghost" aria-pressed={!state.editor} onClick={() => open(null)}>
        <ScanSearch size={17} />
        {t.test}
      </Button>
      <div className="pf-row pf-label">
        {t.documents}
        <b>{docs.length}</b>
      </div>
      <KnowledgeBaseBrowser
        includeMetadataInName
        label={t.documents}
        searchLabel={t.search}
        documents={docs}
        emptyMessage={t.noResults}
        onSelect={(doc) => open(doc.id)}
      />
      <Button variant="secondary" size="sm" onClick={() => open("new")}>
        <Plus size={15} />
        {t.add}
      </Button>
      {failed && (
        <Button size="sm" className="pf-failure" variant="ghost" onClick={() => open(failed.id)}>
          <AlertTriangle size={14} />
          {t.repair}
        </Button>
      )}
      <div className="pf-note">
        <div className="pf-row">
          <Database size={14} />
          {t.totals}
          <strong>{state.docs.reduce((sum, d) => sum + (d.failure ? 0 : d.chunks.length), 0)}</strong>
        </div>
        <p>{t.privacy}</p>
        <small>{t.product}</small>
      </div>
    </div>
  )
}
export function DifyCase({ locale }: { locale?: Locale }) {
  const site = useLocale()
  const lang = locale ?? site.locale
  const t = words[lang]
  const [state, update] = useReducer(reducer, t, initial)
  const failedId = Object.keys(state.errors).find((id) => state.errors[id] && id !== state.editor)
  const [menu, showMenu] = useState(false)
  const [pane, setPane] = useState("output")
  const results = useRef<HTMLElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  function dispatch(a: Parameters<Control["dispatch"]>[0]) {
    if (a.type === "open") {
      showMenu(false)
      setPane(a.id ? "form" : "output")
      title.current?.focus({ preventScroll: true })
    }
    update(a)
  }
  const control = { state, t, dispatch }
  const serial = state.job?.serial
  useEffect(() => {
    if (!serial) return
    const timer = window.setInterval(() => update({ type: "tick", serial }), 300)
    return () => window.clearInterval(timer)
  }, [serial])
  function focusResults() {
    setPane("output")
    requestAnimationFrame(() => {
      if (!results.current) return
      results.current.scrollTop = 0
      results.current.focus({ preventScroll: true })
    })
  }
  const editor = state.editor !== null
  return (
    <div className="pf-case" lang={lang}>
      <div className="pf-work" data-pane={pane}>
        <aside aria-label={t.knowledge}>
          <Library {...control} />
        </aside>
        <div className="pf-main">
          <header className="pf-row pf-head">
            <Button
              className="pf-nav"
              variant="ghost"
              iconOnly
              aria-label={t.open}
              onClick={() => showMenu(true)}
            >
              <PanelLeft size={18} />
            </Button>
            <span className="pf-row">
              <Boxes size={17} />
              {t.knowledge}
              <ChevronRight size={14} />
            </span>
            <h1 tabIndex={-1} ref={title}>
              {editor ? (state.editor === "new" ? t.newTitle : t.edit) : t.test}
            </h1>
            {!state.job && failedId ? (
              <Button
                size="sm"
                className="pf-failure"
                variant="ghost"
                onClick={() => dispatch({ type: "open", id: failedId })}
              >
                <AlertTriangle size={14} />
                {t.failure}
              </Button>
            ) : state.job ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => dispatch({ type: "open", id: state.job!.input.id })}
              >
                {t.progress} {state.job.progress}%
              </Button>
            ) : (
              <small>
                <i />
                {t.local}
              </small>
            )}
          </header>
          <Segmented
            className="pf-panes"
            aria-label={t.toolbar}
            value={pane}
            onValueChange={setPane}
            options={[
              { value: "form", label: editor ? t.configure : t.editQuery },
              { value: "output", label: editor ? t.showPreview : t.showResults },
            ]}
          />
          {editor ? (
            <Editor key={state.editorKey} {...control} />
          ) : (
            <div className="pf-layout">
              <Retrieval {...control} focusResults={focusResults} />
              <Results {...control} focus={results} />
            </div>
          )}
        </div>
      </div>
      <Drawer side="left" open={menu} onOpenChange={showMenu} className="pf-drawer" title={t.knowledge}>
        <Library {...control} />
      </Drawer>
    </div>
  )
}
