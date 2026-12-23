import { Button, Input } from "@limo-ui/react"
import { CornerDownLeft } from "lucide-react"
import { useLayoutEffect, useRef, type KeyboardEvent } from "react"
import "./terminal.css"

const en = {
  outputSuffix: " output",
  empty: "No output yet",
  shortcuts: "Available commands",
  offline: "Offline",
  placeholder: "Type a command",
  submit: "Run command",
}

export const terminalCopy = {
  en,
  "zh-CN": {
    outputSuffix: "输出",
    empty: "暂无输出",
    shortcuts: "可用命令",
    offline: "已离线",
    placeholder: "输入命令",
    submit: "运行命令",
  },
} satisfies Record<"en" | "zh-CN", typeof en>

export type TerminalLine = {
  text: string
  tone?: "command" | "success" | "error" | "muted"
}

export interface CommandTerminalProps {
  locale?: keyof typeof terminalCopy
  label: string
  prompt: string
  lines: readonly TerminalLine[]
  commands: readonly string[]
  value: string
  onValueChange: (value: string) => void
  onSubmit: (command: string) => void
  disabled?: boolean
}

function useTranscript(lines: readonly TerminalLine[]) {
  const log = useRef<HTMLDivElement>(null)
  const attached = useRef(true)
  function follow() {
    const node = log.current
    if (node && attached.current) node.scrollTop = node.scrollHeight - node.clientHeight
  }
  useLayoutEffect(follow, [lines])
  useLayoutEffect(() => {
    if (!window.ResizeObserver) return
    const observer = new ResizeObserver(follow)
    observer.observe(log.current!)
    return () => observer.disconnect()
  }, [])
  function track() {
    const node = log.current!
    attached.current = node.scrollHeight - node.scrollTop - node.clientHeight < 16
  }
  function rejoin() {
    attached.current = true
    follow()
  }
  return { log, track, rejoin }
}

function useCommandInput({ value, lines, onValueChange, onSubmit, disabled }: CommandTerminalProps) {
  const editor = useRef<HTMLInputElement>(null)
  const cursor = useRef<{ items: string[]; index: number } | null>(null)
  const transcript = useTranscript(lines)
  function edit(next: string) {
    cursor.current = null
    onValueChange(next)
  }
  function send(text: string) {
    if (!text.trim() || disabled) return
    transcript.rejoin()
    onSubmit(text.trim())
    edit("")
    editor.current?.focus()
  }
  function navigate(event: KeyboardEvent<HTMLInputElement>) {
    if (disabled || event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.key === "Enter") {
      event.preventDefault()
      send(value)
      return
    }
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return
    if (!cursor.current) {
      if (event.key === "ArrowDown") return
      const history = lines.filter((line) => line.tone === "command").map((line) => line.text)
      if (!history.length) return
      cursor.current = { items: [...history, value], index: history.length }
    }
    event.preventDefault()
    const { items, index } = cursor.current
    const next = Math.max(0, index + (event.key === "ArrowUp" ? -1 : 1))
    cursor.current = next === items.length - 1 ? null : { items, index: next }
    onValueChange(items[next])
  }
  return { ...transcript, editor, edit, send, navigate }
}

export function CommandTerminal(props: CommandTerminalProps) {
  const { label, lines, prompt, commands, value, disabled, locale = "en" } = props
  const copy = terminalCopy[locale]
  const { log, track, editor, edit, send, navigate } = useCommandInput(props)
  return (
    <div className="oc-terminal-root" lang={locale}>
      <div
        ref={log}
        onScroll={track}
        className="oc-terminal-log"
        role="log"
        aria-label={label + copy.outputSuffix}
        tabIndex={0}
      >
        {!lines.length && <div data-tone="muted">{copy.empty}</div>}
        {lines.map(({ text, tone }, index) => (
          <div key={index} data-tone={tone}>
            {tone === "command" && <span aria-hidden>❯ </span>}
            {text}
          </div>
        ))}
      </div>
      {commands.length > 0 && (
        <div className="oc-terminal-shortcuts" role="group" aria-label={copy.shortcuts}>
          {commands.map((command) => (
            <Button
              key={command}
              size="sm"
              variant="secondary"
              disabled={disabled}
              onClick={() => send(command)}
            >
              {command}
            </Button>
          ))}
        </div>
      )}
      <div className="oc-terminal-entry">
        <span title={prompt} dir="auto">
          {prompt}
        </span>
        <Input
          ref={editor}
          aria-label={label}
          placeholder={disabled ? copy.offline : copy.placeholder}
          value={value}
          onValueChange={edit}
          onKeyDown={navigate}
          disabled={disabled}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          dir="ltr"
          enterKeyHint="send"
        />
        <Button
          size="sm"
          variant="ghost"
          iconOnly
          aria-label={copy.submit}
          onClick={() => send(value)}
          disabled={disabled || !value.trim()}
        >
          <CornerDownLeft size={16} aria-hidden />
        </Button>
      </div>
    </div>
  )
}
