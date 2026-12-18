"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { clsx } from "clsx"
import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { Badge, type Tone } from "../controls/status.js"

export type LogLevel = "debug" | "info" | "warning" | "error"

export interface LogEntry {
  id: string
  time: string
  level: LogLevel
  message: string
}

export interface LogExplorerProps {
  label: string
  entries: readonly LogEntry[]
  emptyMessage?: ReactNode
  className?: string
}

const logLevels = {
  debug: { tone: "neutral", label: "Debug" },
  info: { tone: "accent", label: "Info" },
  warning: { tone: "warning", label: "Warning" },
  error: { tone: "danger", label: "Error" },
} satisfies Record<LogLevel, { tone: Tone; label: string }>

export function LogExplorer({
  label,
  entries,
  emptyMessage = "No matching logs.",
  className,
}: LogExplorerProps) {
  const [query, setQuery] = useState("")
  const [level, setLevel] = useState("")
  const [snapshot, setSnapshot] = useState<readonly LogEntry[]>()
  const [following, setFollowing] = useState(false)
  const list = useRef<HTMLUListElement>(null)
  const needle = query.trim().toLocaleLowerCase()
  const filtered = (snapshot ?? entries).filter(
    (entry) => (!level || entry.level === level) && entry.message.toLocaleLowerCase().includes(needle),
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
            aria-label="Search logs"
            placeholder="Search logs"
            value={query}
            onValueChange={setQuery}
          />
          <select
            className="limo-log-select"
            aria-label="Level"
            value={level}
            onChange={(event) => setLevel(event.currentTarget.value)}
          >
            <option value="">All levels</option>
            {Object.entries(logLevels).map(([id, option]) => (
              <option key={id} value={id}>
                {option.label}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setSnapshot(snapshot ? undefined : [...entries])}
          >
            {snapshot ? "Resume" : "Pause"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-pressed={following}
            onClick={() => setFollowing(!following)}
          >
            Follow latest
          </Button>
        </div>
        <ul
          ref={list}
          className="limo-log-entries"
          aria-label="Log entries"
          tabIndex={0}
          onScroll={(event) => {
            const { scrollHeight, scrollTop, clientHeight } = event.currentTarget
            if (following && scrollHeight - scrollTop - clientHeight > 12) setFollowing(false)
          }}
        >
          {filtered.map((entry) => (
            <li key={entry.id}>
              <span className="limo-log-time">{entry.time}</span>
              <Badge tone={logLevels[entry.level].tone}>{logLevels[entry.level].label}</Badge>
              <code>{entry.message}</code>
            </li>
          ))}
          {!filtered.length && <li className="limo-files-empty">{emptyMessage}</li>}
        </ul>
      </AdaptiveHeight>
    </section>
  )
}
