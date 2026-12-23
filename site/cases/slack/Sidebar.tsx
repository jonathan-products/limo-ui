import { useLayoutEffect, useRef, useState } from "react"
import { Bookmark, ChevronRight, Hash, Inbox, MessagesSquare, PencilLine, X } from "lucide-react"
import { Dialog, SearchField } from "@limo-ui/react"
import { channels, team, type Message } from "./messages"
import { channelOf, translate } from "./model"
import { Face } from "./Message"
import { title, type Desk, type Section } from "./SlackCase"

function groups(d: Desk) {
  const { messages, saved, drafts, failed } = d.s
  const parents = new Set(messages.map((m) => m.parent))
  const threads = messages.filter((m) => parents.has(m.id))
  const later = saved.map((id) => messages.find((m) => m.id === id)!).reverse()
  const pending = [...new Set([...Object.keys(drafts), ...Object.keys(failed)])].filter(
    (id) => drafts[id]?.trim() || failed[id],
  )
  return { threads, saved: later, drafts: pending }
}
export function Sidebar({ d }: { d: Desk }) {
  const { s, t, channel } = d
  const lists = groups(d)
  return (
    <nav className="cp-nav" aria-label={t.navigation}>
      <div className="cp-team">
        <b>Canopy</b>
        <span>{t.feature}</span>
      </div>
      {(["threads", "saved", "drafts"] as const).map((key) => {
        const Icon = { threads: MessagesSquare, saved: Bookmark, drafts: PencilLine }[key]
        return (
          <button
            key={key}
            onClick={() => d.view(key)}
            aria-description={String(lists[key].length)}
            aria-pressed={d.section === key}
          >
            <Icon size={17} />
            {t[key]}
            {!!lists[key].length && <small aria-hidden data-count={lists[key].length} />}
          </button>
        )
      })}
      {[false, true].map((direct) => (
        <div className="cp-group" key={String(direct)}>
          <h3>{direct ? t.direct : t.channels}</h3>
          {channels
            .filter((c) => (c.person != null) === direct)
            .map((c) => {
              const list = s.messages.filter((m) => m.channel === c.id && !m.parent)
              const split = list.findIndex((m) => m.id === s.first[c.id])
              const count = split < 0 ? 0 : list.slice(split).filter((m) => m.author !== 4).length
              const name = c.person == null ? c.id : team[c.person]
              return (
                <button
                  key={c.id}
                  aria-label={t.open + " " + name}
                  aria-description={count ? count + " " + t.unread : undefined}
                  aria-pressed={!d.section && channel === c.id}
                  data-new={!!count}
                  onClick={() => d.open(c.id)}
                >
                  {c.person == null ? <Hash size={16} /> : <Face id={c.person} />}
                  <span>{name}</span>
                  {lists.drafts.some((key) => channelOf(s.messages, key) === c.id) && (
                    <PencilLine size={13} aria-label={t.draft} />
                  )}
                  {count > 0 && <b aria-hidden data-count={count} />}
                </button>
              )
            })}
        </div>
      ))}
      <div className="cp-me">
        <Face id={4} />
        <div>
          <b>{team[4]}</b>
          <small>{t.role}</small>
        </div>
      </div>
      <footer>{t.brand}</footer>
    </nav>
  )
}
function Result({ d, m, thread = false }: { d: Desk; m: Message; thread?: boolean }) {
  return (
    <button
      className="cp-result"
      onClick={() => d.jump(thread ? (d.s.messages.find((r) => r.parent === m.id) ?? m) : m)}
    >
      <Face id={m.author} />
      <span>
        <strong>{team[m.author]}</strong>{" "}
        <small>
          {title(m.channel)} · {m.time}
        </small>
        <span>{translate(m.body, d.locale)}</span>
      </span>
      <ChevronRight size={15} />
    </button>
  )
}
export function Collection({ d, section }: { d: Desk; section: Section }) {
  const list = groups(d)
  const { s, t } = d
  return (
    <section className="cp-channel">
      <div className="cp-bar">
        <h2>{t[section]}</h2>
        <button className="cp-icon" aria-label={t.back} onClick={d.close}>
          <X size={18} />
        </button>
      </div>
      <div className="cp-feed cp-collection">
        {!list[section].length && (
          <div className="cp-empty">
            <Inbox />
            <h3>{section === "saved" ? t.emptySaved : t.emptyDrafts}</h3>
            <p>{section === "saved" ? t.savedHelp : t.draftHelp}</p>
          </div>
        )}
        {section === "drafts"
          ? list.drafts.map((key) => {
              const parent = s.messages.find((m) => m.id === key)
              return (
                <button
                  className="cp-result"
                  key={key}
                  onClick={(e) => {
                    d.open(channelOf(s.messages, key)!, true)
                    if (parent) d.thread(key, e.currentTarget)
                  }}
                >
                  <PencilLine size={17} />
                  <span>
                    <strong>{title(channelOf(s.messages, key)!)}</strong>{" "}
                    <small>
                      {parent ? t.thread : ""} {s.failed[key] ? t.failed : t.draft}
                    </small>
                    <span>{s.failed[key] || s.drafts[key]}</span>
                  </span>
                  <ChevronRight size={15} />
                </button>
              )
            })
          : list[section].map((m) => <Result key={m.id} m={m} thread={section === "threads"} d={d} />)}
      </div>
    </section>
  )
}
export function SearchDialog({ d }: { d: Desk }) {
  const { s, t, locale, search, find } = d
  const [query, change] = useState("")
  const input = useRef<HTMLInputElement>(null)
  // Base UI restores focus after the exit transition. Resolve the new destination
  // while the results are closing, even when the message is in another channel.
  const destination = useRef<HTMLElement | null>(null)
  const previous = useRef(d.target)
  useLayoutEffect(() => {
    if (search) {
      destination.current = d.searchButton.current
      previous.current = d.target
    } else if (d.target?.focus && previous.current !== d.target)
      destination.current =
        d.root.current?.querySelector<HTMLElement>('[data-post="' + d.target.id + '"]') ??
        d.searchButton.current
  }, [search, d.target, d.searchButton, d.root])
  const results = s.messages.filter((m) =>
    [team[m.author], title(m.channel), translate(m.body, locale)]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  return (
    <Dialog
      open={search}
      onOpenChange={find}
      className="cp-searchdialog"
      title={t.search}
      initialFocus={input}
      finalFocus={destination}
    >
      <SearchField
        aria-label={t.searchHelp}
        placeholder={t.searchHelp}
        value={query}
        onValueChange={change}
        ref={input}
        clearLabel={t.clear}
        onKeyDown={(event) => {
          if (event.key === "Escape" && query) event.stopPropagation()
        }}
      />
      <div className="cp-results">
        {results.map((m) => (
          <Result key={m.id} d={d} m={m} />
        ))}
        {!results.length && (
          <div className="cp-empty" role="status">
            <h3>{t.none}</h3>
            {t.tryAgain}
          </div>
        )}
      </div>
    </Dialog>
  )
}
