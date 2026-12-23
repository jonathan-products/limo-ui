import { useState } from "react"
import {
  Avatar,
  CollaborationStream,
  CopyButton,
  Dialog,
  Input,
  MessageActions,
  Popover,
} from "@limo-ui/react"
import { Bookmark, Link2, Mail, MessageSquare, SmilePlus, ZoomIn } from "lucide-react"
import { Cover, Portrait } from "./Artwork"
import { team, type Message } from "./messages"
import { address, resolve, translate } from "./model"
import type { Desk } from "./SlackCase"

export function Face({ id }: { id: number }) {
  return <Avatar aria-hidden className="cp-face" fallback={<Portrait id={id} />} />
}
export const icons = ["👍", "❤️", "👀", "🔥", "✅", "🚂"]
export function Picker({
  title,
  choose,
  items = icons,
  children,
}: {
  title: string
  choose: (value: string) => void
  items?: string[]
  children: React.ReactNode
}) {
  const [open, set] = useState(false)
  return (
    <Popover
      open={open}
      onOpenChange={set}
      title={title}
      trigger={
        <button className="cp-icon" aria-label={title} title={title}>
          {children}
        </button>
      }
    >
      <div className={items === icons ? "cp-emojis" : "cp-people"}>
        {items.map((value) => (
          <button
            key={value}
            onClick={() => {
              choose(value)
              set(false)
            }}
          >
            {value}
          </button>
        ))}
      </div>
    </Popover>
  )
}
function Art({ d }: { d: Desk }) {
  return (
    <Dialog
      className="cp-preview"
      title={d.t.proof}
      description={d.t.art}
      trigger={
        <button className="cp-cover" aria-label={d.t.proof}>
          <Cover />
          <span data-label={d.t.file} aria-hidden>
            <ZoomIn size={14} />
          </span>
        </button>
      }
    >
      <Cover />
    </Dialog>
  )
}
function Actions({ m, d, nested }: { m: Message; d: Desk; nested: boolean }) {
  const { t, s, dispatch } = d
  const saved = s.saved.includes(m.id)
  const save = saved ? t.unsave : t.save
  const link = typeof window !== "undefined" ? address(location.href, m.id) : ""
  return (
    <div className="cp-actions" role="group" aria-label={t.manage + " · " + team[m.author]}>
      <Picker title={t.react} choose={(icon) => dispatch({ type: "react", id: m.id, icon })}>
        <SmilePlus size={16} />
      </Picker>
      {!nested && (
        <button
          className="cp-icon"
          aria-label={t.reply}
          title={t.reply}
          onClick={(e) => d.thread(m.id, e.currentTarget)}
        >
          <MessageSquare size={16} />
        </button>
      )}
      <button
        className="cp-icon"
        aria-label={save}
        title={save}
        aria-pressed={saved}
        onClick={() => dispatch({ type: "save", id: m.id })}
      >
        <Bookmark size={16} fill={saved ? "currentColor" : "none"} />
      </button>
      {resolve(m.id) ? (
        <Dialog
          title={t.link}
          description={t.linkHelp}
          trigger={
            <button className="cp-icon" aria-label={t.link} title={t.link}>
              <Link2 size={16} />
            </button>
          }
        >
          <Input readOnly value={link} aria-label={t.link} onFocus={(e) => e.target.select()} />
          <CopyButton text={link} />
        </Dialog>
      ) : (
        <MessageActions copyText={translate(m.body, d.locale)} />
      )}
      {!nested && m.author !== 4 && (
        <button
          className="cp-icon"
          aria-label={t.mark}
          title={t.mark}
          onClick={() => {
            dispatch({ type: "read", channel: m.channel, first: m.id })
            d.point({ id: m.id, focus: true })
          }}
        >
          <Mail size={16} />
        </button>
      )}
    </div>
  )
}
function Content({ m, d, nested }: { m: Message; d: Desk; nested: boolean }) {
  const { s, t, locale, dispatch } = d
  const mine = s.mine[m.id] ?? []
  const replies = nested ? [] : s.messages.filter((r) => r.parent === m.id)
  const selected = !nested && d.panel?.key === m.id
  const saved = s.saved.includes(m.id)
  const reactions = Array.from(new Set([...Object.keys(m.reactions ?? {}), ...mine]))
  return (
    <div
      className="cp-message"
      tabIndex={d.target?.focus && d.target.id === m.id ? 0 : -1}
      data-post={nested && !m.parent ? "parent-" + m.id : m.id}
      data-active={selected}
      data-saved={saved}
      data-jump={d.target?.id === m.id}
    >
      <Face id={m.author} />

      <p>
        {translate(m.body, locale)
          .split(/(#print-check|@(?:Mae Sato|Idris Bell|Jo Marin|Leo Yu))/g)
          .map((part, i) =>
            part === "#print-check" ? (
              <button key={i} className="cp-tag" onClick={() => d.open("print-check")}>
                {part}
              </button>
            ) : part.startsWith("@") ? (
              <mark key={i}>{part}</mark>
            ) : (
              part
            ),
          )}
      </p>
      {m.id === "proof" && !nested && <Art d={d} />}
      {m.id === "proof" && nested && (
        <span className="cp-mini">
          <Cover />
          {t.proof}
        </span>
      )}
      <div className="cp-tools">
        <Actions d={d} m={m} nested={nested} />
        {!!reactions.length && (
          <div className="cp-reactions">
            {reactions.map((icon) => (
              <button
                key={icon}
                aria-pressed={mine.includes(icon)}
                onClick={() => dispatch({ type: "react", id: m.id, icon })}
              >
                <span>{icon}</span>
                {(m.reactions?.[icon] ?? 0) + Number(mine.includes(icon))}
              </button>
            ))}
          </div>
        )}
      </div>
      {!!replies.length && (
        <button className="cp-replies" onClick={(e) => d.thread(m.id, e.currentTarget)}>
          <span>
            {[...new Set(replies.map((r) => r.author))].slice(0, 3).map((id) => (
              <Face key={id} id={id} />
            ))}
          </span>
          {replies.length} {replies.length === 1 ? t.oneReply : t.replies}
          <small>{replies.at(-1)?.time}</small>
        </button>
      )}
    </div>
  )
}
export function Stream({ d, list, nested = false }: { d: Desk; list: Message[]; nested?: boolean }) {
  return (
    <CollaborationStream
      label={nested ? d.t.thread : d.t.channel}
      events={list.map((m) => ({
        id: m.id,
        author: team[m.author],
        time: m.time,
        kind: d.s.saved.includes(m.id) ? d.t.pinned : undefined,
        content: <Content d={d} nested={nested} m={m} />,
      }))}
    />
  )
}
