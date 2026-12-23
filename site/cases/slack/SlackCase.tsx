import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react"
import { Button, Drawer, Switch } from "@limo-ui/react"
import { ArrowLeft, CheckCheck, Hash, Menu, MountainSnow, Search, Sparkles, X } from "lucide-react"
import { useLocale, type Locale } from "../../i18n"
import { channels, team, type Message } from "./messages"
import { reduce, resolve, scope, start, summary, translate, type Row } from "./model"
import { words } from "./words"
import { Composer } from "./Composer"
import { Face, Stream } from "./Message"
import { Sidebar, SearchDialog, Collection } from "./Sidebar"
import { Recap } from "./Recap"
import "./canopy.css"

export type Section = "threads" | "saved" | "drafts"
type Panel = { type: "thread" | "summary"; key: string } | null
export function title(id: string) {
  const person = channels.find((c) => c.id === id)?.person
  return person == null ? "#" + id : team[person]
}
function useDesk(locale: Locale) {
  const [s, dispatch] = useReducer(reduce, null, start)
  const [channel, select] = useState("night-train")
  const [panel, setPanel] = useState<Panel>(() =>
    typeof window !== "undefined" && window.matchMedia?.("(min-width: 1100px)").matches
      ? { type: "thread", key: "proof" }
      : null,
  )
  const [section, setSection] = useState<Section | null>(null)
  const [offline, disconnect] = useState(false)
  const [nav, menu] = useState(false)
  const [search, find] = useState(false)
  const [invalid, warn] = useState(false)
  const [target, point] = useState<{ id: string; focus: boolean } | null>(null)
  const [recaps, update] = useState<Record<string, Row[]>>({})
  const origin = useRef<HTMLElement | null>(null)
  const searchButton = useRef<HTMLButtonElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const t = words[locale]
  const current = channels.find((c) => c.id === channel)!
  const posts = s.messages.filter((m) => m.channel === channel && !m.parent)
  const resumeDraft = useRef(false)
  useLayoutEffect(() => {
    if (!resumeDraft.current || section) return
    resumeDraft.current = false
    const pane = panel ? ".cp-panel" : ".cp-channel"
    root.current?.querySelector<HTMLTextAreaElement>(pane + " .cp-compose textarea")?.focus()
  }, [section, panel])
  const open = (id: string, fromDraft = false) => {
    resumeDraft.current = fromDraft
    origin.current = null
    select(id)
    menu(false)
    setSection(null)
    setPanel(null)
    point(null)
  }
  const view = (section: Section) => {
    origin.current = null
    menu(false)
    setSection(section)
    setPanel(null)
    point(null)
  }
  const close = () => {
    setPanel(null)
    setSection(null)
    requestAnimationFrame(() => {
      const node = origin.current
      const fallback = root.current?.querySelector<HTMLElement>(".cp-channel-title")
      ;(node?.isConnected && node.getClientRects().length ? node : fallback)?.focus()
    })
  }
  const thread = (key: string, trigger: HTMLElement) => {
    if (!trigger.closest(".cp-panel")) origin.current = trigger
    setPanel({ type: "thread", key })
    point(null)
  }
  const recap = (key: string, trigger?: HTMLElement) => {
    if (trigger && !trigger.closest(".cp-panel")) origin.current = trigger
    point(null)
    update((all) => ({ ...all, [key]: summary(scope(s.messages, key), all[key]) }))
    setPanel({ type: "summary", key })
  }
  const jump = (m: Message) => {
    origin.current = null
    select(m.channel)
    find(false)
    setSection(null)
    menu(false)
    setPanel(m.parent ? { type: "thread", key: m.parent } : null)
    point({ id: m.id, focus: true })
  }
  const follow = (id: string) => {
    const source = resolve(id)
    if (source) jump(source)
    warn(!source)
  }
  return {
    s,
    t,
    locale,
    dispatch,
    channel,
    current,
    posts,
    panel,
    section,
    offline,
    disconnect,
    nav,
    menu,
    search,
    find,
    invalid,
    warn,
    target,
    point,
    recaps,
    update,
    root,
    searchButton,
    open,
    view,
    thread,
    recap,
    jump,
    close,
    follow,
  }
}
export type Desk = ReturnType<typeof useDesk>
function useNavigation(d: Desk) {
  const { root, find, target } = d
  useEffect(() => {
    function visit() {
      const url = new URL(location.href)
      const id = url.searchParams.get("slackMessage")
      if (url.hash !== "#/cases/slack" || id === null) return
      d.follow(id)
      url.searchParams.delete("slackMessage")
      try {
        history.replaceState(history.state, "", url)
      } catch {
        /* Offline file URLs can forbid replacing query strings. */
      }
    }
    function keys(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector('[role="dialog"]')
      ) {
        e.preventDefault()
        find(true)
      }
    }
    visit()
    window.addEventListener("popstate", visit)
    window.addEventListener("keydown", keys)
    return () => {
      window.removeEventListener("popstate", visit)
      window.removeEventListener("keydown", keys)
    }
  }, [find])
  useLayoutEffect(() => {
    if (!target) return
    const id = requestAnimationFrame(() => {
      const node = root.current?.querySelector<HTMLElement>('[data-post="' + target.id + '"]')
      if (target.focus) node?.focus({ preventScroll: true })
      node?.closest("li")?.scrollIntoView?.({ block: "nearest" })
    })
    return () => cancelAnimationFrame(id)
  }, [target, root])
}
function Top({ d }: { d: Desk }) {
  const { t } = d
  return (
    <header className="cp-top">
      <Drawer
        className="cp-navdrawer"
        open={d.nav}
        onOpenChange={d.menu}
        title={t.navigation}
        side="left"
        trigger={
          <button className="cp-menu" aria-label={t.menu}>
            <Menu size={19} />
          </button>
        }
      >
        <Sidebar d={d} />
      </Drawer>
      <div className="cp-brand">
        <MountainSnow size={24} />
        <strong>Canopy</strong>
        <span>{t.demo}</span>
      </div>
      <button
        ref={d.searchButton}
        className="cp-search"
        onClick={() => d.find(true)}
        aria-keyshortcuts="Meta+k Control+k"
      >
        <Search size={16} />
        <span>{t.search}</span>
        <kbd aria-hidden data-shortcut="⌘ K" />
      </button>
      <div className="cp-connection" data-offline={d.offline} title={t.networkHelp}>
        <span>{t.network}</span>
        <Switch checked={d.offline} onCheckedChange={d.disconnect} aria-label={t.network} />
      </div>
      <SearchDialog d={d} />
    </header>
  )
}
function Channel({ d }: { d: Desk }) {
  const { channel, current, t, locale, posts, s } = d
  const split = posts.findIndex((m) => m.id === s.first[channel])
  const header = (
    <div className="cp-divider">
      <span>{t.title}</span>
    </div>
  )
  return (
    <section className="cp-channel" aria-label={title(channel)}>
      <div className="cp-bar">
        <div className="cp-channel-title" tabIndex={-1}>
          <h2>
            {current.person == null ? <Hash size={20} /> : <Face id={current.person} />}
            {title(channel).replace(/^#/, "")}
          </h2>
          <span>{translate(current.topic, locale)}</span>
        </div>
        <button
          className="cp-generate"
          aria-label={t.digest}
          title={t.digest}
          disabled={!posts.length}
          onClick={(e) => d.recap(channel, e.currentTarget)}
        >
          <Sparkles size={16} />
          <span>{t.summarize}</span>
        </button>
      </div>
      <div className="cp-feed" key={channel}>
        {posts.length ? (
          header
        ) : (
          <div className="cp-empty">
            <Hash />
            <h3>{t.newChannel}</h3>
            <p>{t.channelHelp}</p>
          </div>
        )}
        {split > 0 && <Stream d={d} list={posts.slice(0, split)} />}
        {split >= 0 && (
          <div className="cp-new">
            <span>{t.first}</span>
            <button
              onClick={(e) => {
                e.currentTarget
                  .closest(".cp-channel")
                  ?.querySelector<HTMLElement>(".cp-channel-title")
                  ?.focus()
                d.dispatch({ type: "read", channel, first: "" })
              }}
            >
              <CheckCheck size={14} />
              {t.read}
            </button>
          </div>
        )}
        {!!posts.length && <Stream d={d} list={posts.slice(Math.max(split, 0))} />}
      </div>
      <Composer d={d} id={channel} />
    </section>
  )
}
function PanelView({ d }: { d: Desk }) {
  const { panel, s, t, channel, close } = d
  const ref = useRef<HTMLButtonElement>(null)
  const first = useRef(true)
  useLayoutEffect(() => {
    if (!first.current && panel && !d.target) ref.current?.focus()
    first.current = false
  }, [panel?.type, panel?.key])
  if (!panel) return null
  const thread = panel.type === "thread"
  const list = scope(s.messages, panel.key)
  const back = panel.key !== channel && !thread
  return (
    <section key={panel.type + panel.key} className="cp-panel" aria-label={thread ? t.thread : t.summary}>
      <div className="cp-bar">
        {back && (
          <button
            className="cp-icon"
            aria-label={t.view}
            onClick={(e) => d.thread(panel.key, e.currentTarget)}
          >
            <ArrowLeft size={17} />
          </button>
        )}
        <h2>{thread ? t.thread : t.summary}</h2>
        <small>{title(channel)}</small>
        {thread && (
          <button
            className="cp-icon"
            aria-label={t.short}
            title={t.short}
            onClick={(e) => d.recap(panel.key, e.currentTarget)}
          >
            <Sparkles size={17} />
          </button>
        )}
        <button className="cp-icon" ref={ref} aria-label={t.close} onClick={close}>
          <X size={18} />
        </button>
      </div>
      {thread ? (
        <>
          <div className="cp-feed">
            <Stream d={d} list={list.slice(0, 1)} nested />
            <div className="cp-rule">
              {list.length > 1
                ? list.length - 1 + " " + (list.length === 2 ? t.oneReply : t.replies)
                : t.emptyThread}
            </div>
            {list.length > 1 && <Stream d={d} list={list.slice(1)} nested />}
          </div>
          <Composer d={d} id={panel.key} />
        </>
      ) : (
        <Recap d={d} id={panel.key} />
      )}
    </section>
  )
}
export function SlackCase({ locale }: { locale?: Locale } = {}) {
  const site = useLocale()
  const d = useDesk(locale ?? site.locale)
  useNavigation(d)
  const { t } = d
  return (
    <div
      className="cp-app"
      ref={d.root}
      lang={d.locale}
      onKeyDown={(e) => {
        if (
          e.key === "Escape" &&
          !e.defaultPrevented &&
          (d.panel || d.section) &&
          !d.nav &&
          !d.search &&
          e.currentTarget.contains(e.target as Node)
        )
          d.close()
      }}
    >
      <Top d={d} />
      {d.invalid && (
        <div className="cp-warning" role="alert">
          {t.invalid}
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              const heading = d.root.current?.querySelector<HTMLElement>(".cp-channel-title")
              const destination = heading?.getClientRects().length ? heading : d.searchButton.current
              destination?.focus()
              d.warn(false)
            }}
          >
            {t.dismiss}
          </Button>
        </div>
      )}
      <div className="cp-body" data-panel={!!d.panel}>
        <aside>
          <Sidebar d={d} />
        </aside>
        {d.section ? <Collection d={d} section={d.section} /> : <Channel d={d} />}
        <PanelView d={d} />
      </div>
    </div>
  )
}
