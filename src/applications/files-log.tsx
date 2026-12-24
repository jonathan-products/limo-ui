"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { clsx } from "clsx"
import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { Badge, type Tone } from "../controls/status.js"

const en = {
  debug: "Debug",
  info: "Info",
  warning: "Warning",
  error: "Error",
  search: "Search logs",
  level: "Level",
  all: "All levels",
  resume: "Resume",
  pause: "Pause",
  follow: "Follow latest",
  entries: "Log entries",
  empty: "No matching logs.",
}
const messages = {
  en,
  "zh-CN": {
    debug: "调试",
    info: "信息",
    warning: "警告",
    error: "错误",
    search: "搜索日志",
    level: "级别",
    all: "全部级别",
    resume: "继续",
    pause: "暂停",
    follow: "跟随最新日志",
    entries: "日志条目",
    empty: "没有匹配的日志。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export type LogLevel = "debug" | "info" | "warning" | "error"

export interface LogEntry {
  id: string
  time: string
  level: LogLevel
  message: string
  /** Optional additional search terms, not rendered or stored as message text. */
  searchAliases?: readonly string[]
}

export interface LogExplorerProps {
  label: string
  entries: readonly LogEntry[]
  /** Render the raw entry for the current presentation language, including paused snapshots. */
  renderMessage?: (entry: LogEntry) => string
  emptyMessage?: ReactNode
  className?: string
}

const logLevels = {
  debug: { tone: "neutral", label: "Debug" },
  info: { tone: "accent", label: "Info" },
  warning: { tone: "warning", label: "Warning" },
  error: { tone: "danger", label: "Error" },
} satisfies Record<LogLevel, { tone: Tone; label: string }>

export function LogExplorer({ label, entries, renderMessage, emptyMessage, className }: LogExplorerProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const present = (entry: LogEntry) => renderMessage?.(entry) ?? entry.message
  const [query, setQuery] = useState("")
  const [level, setLevel] = useState("")
  const [snapshot, setSnapshot] = useState<readonly LogEntry[]>()
  const [following, setFollowing] = useState(false)
  const list = useRef<HTMLUListElement>(null)
  const needle = query.trim().toLocaleLowerCase()
  const filtered = (snapshot ?? entries).filter(
    (entry) =>
      (!level || entry.level === level) &&
      [entry.message, present(entry), ...(entry.searchAliases ?? [])].some((text) =>
        text.toLocaleLowerCase().includes(needle),
      ),
  )

  useLayoutEffect(() => {
    if (following && list.current) list.current.scrollTop = list.current.scrollHeight
  }, [following, filtered.length, filtered.at(-1)?.id])

  return (
    <section className={clsx("limo-log-browser", className)} aria-label={label}>
      <AdaptiveHeight>
        <div className="limo-log-controls">
          <Input
            type="search"
            aria-label={copy.search}
            placeholder={copy.search}
            value={query}
            onValueChange={setQuery}
          />
          <select
            className="limo-log-select"
            aria-label={copy.level}
            value={level}
            onChange={(event) => setLevel(event.currentTarget.value)}
          >
            <option value="">{copy.all}</option>
            {(Object.keys(logLevels) as LogLevel[]).map((id) => (
              <option key={id} value={id}>
                {copy[id]}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setSnapshot(snapshot ? undefined : [...entries])}
          >
            {snapshot ? copy.resume : copy.pause}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-pressed={following}
            onClick={() => setFollowing(!following)}
          >
            {copy.follow}
          </Button>
        </div>
        <ul
          ref={list}
          className="limo-log-entries"
          aria-label={copy.entries}
          tabIndex={0}
          onScroll={(event) => {
            const { scrollHeight, scrollTop, clientHeight } = event.currentTarget
            if (following && scrollHeight - scrollTop - clientHeight > 12) setFollowing(false)
          }}
        >
          {filtered.map((entry) => (
            <li key={entry.id}>
              <span className="limo-log-time">{entry.time}</span>
              <Badge tone={logLevels[entry.level].tone}>{copy[entry.level]}</Badge>
              <code>{present(entry)}</code>
            </li>
          ))}
          {!filtered.length && (
            <li className="limo-files-empty">{emptyMessage === undefined ? copy.empty : emptyMessage}</li>
          )}
        </ul>
      </AdaptiveHeight>
    </section>
  )
}
