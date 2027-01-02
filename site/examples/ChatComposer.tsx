import { useEffect, useRef, useState } from "react"
import {
  AdaptiveHeight,
  Button,
  ChatComposer,
  useLimoLocale,
  type LimoLocale,
  type QueuedFollowUp,
} from "@limo-ui/react"
import { FileCheck2, NotebookPen } from "lucide-react"

const en = {
  placeholder: "What needs a follow-up?",
  title: "Design review",
  hint: "Paste 120+ characters to attach an editable note. While a reply is running, Enter queues the draft.",
  last: "Last sent locally",
  bytes: "bytes",
  simulate: "Simulate a running reply",
  steered: "Applied to the running turn",
}
const messages = {
  en,
  "zh-CN": {
    placeholder: "有哪些事项需要跟进？",
    title: "设计评审",
    hint: "粘贴满 120 个字符的文本，即可生成可编辑的笔记。回复进行中时，按 Enter 会把草稿加入队列。",
    last: "上次在本地发送",
    bytes: "字节",
    simulate: "模拟正在回复",
    steered: "已应用到当前回复",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = messages[locale]
  const [last, setLast] = useState<{ message: string; files: readonly File[] }>()
  const [loading, setLoading] = useState(false)
  const [queued, setQueued] = useState<QueuedFollowUp[]>([])
  const [autoSendNext, setAutoSendNext] = useState(false)
  const [steered, setSteered] = useState("")
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(
    () => () => {
      clearTimeout(timer.current)
    },
    [],
  )
  function send(message: string, files: readonly File[]) {
    setLast({ message, files })
    setLoading(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setLoading(false), 5000)
  }
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: 12, minWidth: 0 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 550, flexWrap: "wrap" }}>
        <NotebookPen aria-hidden size={18} />
        {t.title}
        <Button
          size="sm"
          variant={loading ? "secondary" : "ghost"}
          onClick={() => {
            if (loading) {
              clearTimeout(timer.current)
              setLoading(false)
              return
            }
            send(t.simulate, [])
          }}
        >
          {t.simulate}
        </Button>
      </div>
      <ChatComposer
        allowAttachments
        pasteTextThreshold={120}
        loading={loading}
        onStop={() => {
          clearTimeout(timer.current)
          setLoading(false)
        }}
        queuedMessages={queued}
        autoSendNext={autoSendNext}
        onAutoSendNextChange={setAutoSendNext}
        onQueueMessage={(text) =>
          setQueued((current) => [...current, { id: "q-" + String(current.length + 1), text }])
        }
        onSteerQueued={(id) => {
          const item = queued.find((entry) => entry.id === id)
          if (item) setSteered(item.text)
          setQueued((current) => current.filter((entry) => entry.id !== id))
        }}
        onEditQueued={(id) => setQueued((current) => current.filter((entry) => entry.id !== id))}
        onRemoveQueued={(id) => setQueued((current) => current.filter((entry) => entry.id !== id))}
        onSend={send}
        placeholder={t.placeholder}
      />
      <AdaptiveHeight>
        <output
          style={{
            display: "grid",
            gap: 6,
            fontSize: 13,
            lineHeight: 1.5,
            color: "var(--limo-muted)",
            overflowWrap: "anywhere",
          }}
        >
          {steered && (
            <span>
              {t.steered}: {steered}
            </span>
          )}
          {last ? (
            <>
              <strong>{t.last}</strong>
              {last.message && (
                <span
                  style={{
                    whiteSpace: "pre-wrap",
                    maxHeight: "7rem",
                    overflow: "auto",
                    color: "var(--limo-fg)",
                  }}
                >
                  {last.message}
                </span>
              )}
              {last.files.map((file, index) => (
                <span key={index} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <FileCheck2 aria-hidden size={16} style={{ flex: "none" }} />
                  {file.name} · {file.size.toLocaleString(locale)} {t.bytes}
                </span>
              ))}
            </>
          ) : (
            t.hint
          )}
        </output>
      </AdaptiveHeight>
    </div>
  )
}
