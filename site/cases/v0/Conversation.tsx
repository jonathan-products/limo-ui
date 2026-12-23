import { useLayoutEffect, useRef, useState } from "react"
import { AdaptiveHeight, Button, ChatComposer, Popover } from "@limo-ui/react"
import { ArrowUpRight, Check, ChevronRight, CircleAlert, Lightbulb, Sparkles, Layers2 } from "lucide-react"
import { useV0 } from "./locale"
import { stages, type Builder } from "./builder"
import { type Revision } from "./model"

function Snapshot({ item, active, open }: { item: Revision; active: boolean; open: () => void }) {
  const { t, display } = useV0()
  const { design, id } = item
  return (
    <button className="vb-snapshot" type="button" aria-pressed={active} onClick={open}>
      <span className="vb-thumb" data-accent={design.accent} aria-hidden>
        <svg viewBox="0 0 52 28" fill="none" stroke="currentColor" strokeWidth="2.4">
          {design.chart === "line" ? (
            <path d="M1 24 9 16 16 20 26 8 33 12 39 9 44 13 51 3" />
          ) : (
            [9, 16, 11, 20, 15, 24].map((height, i) => (
              <rect
                fill="currentColor"
                stroke="none"
                key={i}
                x={i * 9 + 1}
                y={27 - height}
                width={6}
                height={height}
                rx={1.5}
              />
            ))
          )}
        </svg>
      </span>
      <span>
        <strong>{display(design.title)}</strong>
        <small>
          {t("Open")} {id} · {design.days} {t("days")} · {design.chart === "bars" ? t("Bars") : t("Line")}
        </small>
      </span>
      {active ? <Check size={16} /> : <ChevronRight size={16} />}
    </button>
  )
}

function Suggestions({ state }: { state: Builder }) {
  const { display } = useV0()
  const { design } = state.shown
  const prompts = [
    design.chart === "line" ? "Violet bars" : "Teal line",
    design.days === 7 ? "Show 30 days" : "Show 7 days",
    design.orders ? "Hide orders" : "Add orders",
  ]
  return (
    <div className="vb-chips">
      {prompts.map((prompt) => (
        <button key={prompt} type="button" onClick={() => state.send(prompt)}>
          {display(prompt)}
          <ArrowUpRight size={12} aria-hidden />
        </button>
      ))}
    </div>
  )
}

function Progress({ state, edit }: { state: Builder; edit: (text?: string) => void }) {
  const { t, display, locale } = useV0()
  const build = state.build!
  const { error, paused, phase, prompt, base } = build
  if (error)
    return (
      <div className="vb-warning" role="alert">
        <CircleAlert size={16} />
        <span>{display(error)}</span>
        <Button size="sm" variant="secondary" onClick={() => edit(prompt)}>
          {t("Edit request")}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => edit()}>
          {t("Dismiss")}
        </Button>
      </div>
    )
  return (
    <div className="vb-progress">
      <span role="status">
        {paused ? t("Paused") : display(stages[phase])} · {locale === "zh-CN" ? "基于" : "from"} {base.id}
      </span>
      {paused ? (
        <div className="vb-row">
          <Button size="sm" onClick={() => state.pause(false)}>
            {t("Continue")}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => edit()}>
            {t("Discard")}
          </Button>
        </div>
      ) : (
        <div className="vb-steps" aria-hidden>
          {stages.map((name, i) => (
            <i key={name} data-active={i <= phase} />
          ))}
        </div>
      )}
    </div>
  )
}

function Tips() {
  const { t } = useV0()
  return (
    <Popover
      title={t("Local design commands")}
      align="start"
      side="top"
      trigger={
        <Button size="sm" variant="ghost">
          <Lightbulb size={15} />
          {t("Prompt tips")}
        </Button>
      }
    >
      <div className="vb-tips">
        {t(
          "Start with “Create a store dashboard” or edit the selected version. Combine any of these changes in English or Chinese.",
        )}
        <ul>
          <li>{t("Blue, teal, violet or orange")}</li>
          <li>{t("Line chart or bars")}</li>
          <li>{t("7, 14 or 30 days")}</li>
          <li>{t("Show or hide recent orders")}</li>
          <li>{t("Compact or spacious")}</li>
          <li>{t("Rename to “Daily report”")}</li>
        </ul>
        {t("Only recognized changes are applied. This template runs locally.")}
      </div>
    </Popover>
  )
}

export function Conversation({
  state,
  open,
  active,
}: {
  state: Builder
  open: (id: string) => void
  active: boolean
}) {
  const { t, display, summary, locale } = useV0()
  const { versions, shown, build, running } = state
  const [draft, setDraft] = useState("")
  const root = useRef<HTMLElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const following = useRef(true)
  const redirect = useRef(false)
  function prompt() {
    return root.current?.querySelector("textarea")
  }
  function edit(text?: string) {
    state.discard()
    if (text) setDraft((prev) => (prev && prev !== text ? text + "\n" + prev : text))
    redirect.current = true
  }
  useLayoutEffect(() => {
    const host = log.current!
    function align() {
      if (!host.clientHeight) return
      if (following.current && !host.contains(document.activeElement)) host.scrollTop = host.scrollHeight
      host.toggleAttribute("data-scrolled", host.scrollTop > 0)
    }
    align()
    if (typeof ResizeObserver === "undefined") return
    const resize = new ResizeObserver(align)
    resize.observe(host)
    return () => resize.disconnect()
  }, [versions, build?.prompt, active])
  useLayoutEffect(() => {
    if (build?.paused) root.current?.querySelector<HTMLButtonElement>(".vb-progress button")?.focus()
    else if (redirect.current || (running && document.activeElement === document.body)) prompt()?.focus()
    redirect.current = false
  }, [build?.paused, running, !!build])
  return (
    <aside ref={root} className="vb-chat" aria-label={t("Design conversation")}>
      <div className="vb-brand vb-row">
        <span className="vb-mark">
          <Layers2 size={17} />
        </span>
        <strong>Northstar</strong>
        <small>{t("UI builder")}</small>
      </div>
      <div
        className="vb-log"
        ref={log}
        role="log"
        aria-label={t("Project conversation")}
        tabIndex={0}
        onScroll={({ currentTarget: host }) => {
          if (!host.clientHeight) return
          following.current = host.scrollHeight - host.clientHeight - host.scrollTop < 8
          host.toggleAttribute("data-scrolled", host.scrollTop > 0)
        }}
      >
        {versions.map((item) => (
          <article key={item.id}>
            <p className="vb-request">{summary(item.prompt)}</p>
            <div className="vb-reply">
              <Sparkles size={17} aria-hidden />
              <div>
                <p>{summary(item.summary)}</p>
                <Snapshot item={item} active={shown.id === item.id} open={() => open(item.id)} />
              </div>
            </div>
          </article>
        ))}
        {build && <p className="vb-request">{display(build.prompt)}</p>}
      </div>
      <div className="vb-compose">
        <AdaptiveHeight>
          {build ? <Progress state={state} edit={edit} /> : <Suggestions state={state} />}
        </AdaptiveHeight>
        <ChatComposer
          label={t("Describe a change")}
          placeholder={
            locale === "zh-CN" ? `描述对 ${shown.id} 的修改…` : "Ask for changes to " + shown.id + "…"
          }
          value={draft}
          onValueChange={setDraft}
          onSend={state.send}
          loading={running}
          disabled={!!build?.paused}
          onStop={() => state.pause(true)}
          actions={
            <>
              <Tips />
              <span className="vb-base">{build?.base.id ?? shown.id}</span>
            </>
          }
        />
        <small>{t("v0 / Lovable-inspired · Local simulation")}</small>
      </div>
    </aside>
  )
}
