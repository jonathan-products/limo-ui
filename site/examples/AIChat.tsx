import { createContext, useContext, useState, useRef, useEffect } from "react"
import {
  AIChat,
  AIOrb,
  Button,
  DropdownMenu,
  type ChatMessage,
  type QueuedFollowUp,
  useLimoLocale,
  type LimoLocale,
} from "@limo-ui/react"
import { ArrowDownToLine, ChevronDown, Sparkles } from "lucide-react"

const en = {
  Auto: "Auto",
  Rewrite: "Rewrite",
  Summarize: "Summarize",
  welcome: "How can I help?",
  load: "Load sample conversation",
  stream: "Stream sample reply",
  showJump: "Show jump button",
  simulate: "Simulate a running reply",
  steered: "Steered the running turn with",
  received: "Local preview received your message. Try Rewrite or Summarize for a text transformation.",
  rewrite: (text: string) => "Could you help me with " + text.toLowerCase().replace(/[.?!]+$/, "") + "?",
  q1: "What changed in the project brief?",
  a1: "The brief now separates evidence from recommendations. Each recommendation includes the research question it answers and the supporting sources.",
  q2: "Can we keep the wording of the original questions for reviewers?",
  a2: "Yes. The review appendix includes the original wording, a summary of the discussion, and the remaining disagreements. The main brief links to the relevant appendix sections.",
  q3: "What would help people compare the new and old drafts?",
  a3: "A short change log will show where the structure changed and which decisions still need approval. Keep it near the front so reviewers can find it without scrolling through both drafts.",
  q4: "Please outline what should go into that change log.",
  a4: "The latest draft keeps the research notes next to the original questions.",
  detail: (index: number) =>
    `Follow-up detail ${index}: keep the sourced passages, note the unresolved questions, and add the relevant page references before circulating the draft.`,
}
const messagesByLocale = {
  en,
  "zh-CN": {
    Auto: "自动",
    Rewrite: "改写",
    Summarize: "摘要",
    welcome: "有什么可以帮你？",
    load: "加载示例对话",
    stream: "流式生成示例回复",
    showJump: "显示跳转按钮",
    simulate: "模拟正在回复",
    steered: "已用以下内容引导当前回复：",
    received: "本地预览已收到你的消息。选择改写或摘要可以体验文本转换。",
    rewrite: (text: string) => "可以帮我处理" + text.replace(/[。？！.?!]+$/, "") + "吗？",
    q1: "项目简报有哪些变化？",
    a1: "简报现在将证据与建议分开。每条建议都包含它所回答的研究问题及支持来源。",
    q2: "可以保留原始问题的措辞，供审阅者参考吗？",
    a2: "可以。审阅附录包含原始措辞、讨论摘要及尚未解决的分歧。主简报链接到相应附录章节。",
    q3: "如何帮助大家比较新旧草案？",
    a3: "一份简短的变更日志可以标明结构变化和尚待批准的决策。将它放在简报前部，便于审阅者快速查看，而不必翻阅两份草案。",
    q4: "请列出变更日志应该包含哪些内容。",
    a4: "最新草案将研究笔记放在原始问题旁边。",
    detail: (index: number) =>
      `补充细节 ${index}：保留原始出处，记录未解决的问题，并在发送草案之前补充相关页码引用。`,
  },
} satisfies Record<LimoLocale, typeof en>
type Mode = "Auto" | "Rewrite" | "Summarize"
type FixtureKey = "q1" | "a1" | "q2" | "a2" | "q3" | "a3" | "q4"
const sampleUpdates = createContext(0)
function Fixture({ id }: { id: FixtureKey }) {
  const { locale } = useLimoLocale()
  return <>{messagesByLocale[locale][id]}</>
}
function LocalAnswer({ content, mode }: { content: string; mode: Mode }) {
  const { locale } = useLimoLocale()
  const t = messagesByLocale[locale]
  return (
    <>
      {mode === "Summarize"
        ? content.split(/\s+/).slice(0, 8).join(" ")
        : mode === "Rewrite"
          ? t.rewrite(content)
          : t.received}
    </>
  )
}

function SampleReply() {
  const count = useContext(sampleUpdates)
  const { locale } = useLimoLocale()
  const copy = messagesByLocale[locale]
  return (
    <>
      {copy.a4}
      {Array.from({ length: count }, (_, index) => (
        <p key={index}>{copy.detail(index + 1)}</p>
      ))}
    </>
  )
}

const sampleMessages: ChatMessage[] = [
  { id: "sample-1", role: "user", content: <Fixture id="q1" /> },
  {
    id: "sample-2",
    role: "assistant",
    content: <Fixture id="a1" />,
  },
  {
    id: "sample-3",
    role: "user",
    content: <Fixture id="q2" />,
  },
  {
    id: "sample-4",
    role: "assistant",
    content: <Fixture id="a2" />,
  },
  { id: "sample-5", role: "user", content: <Fixture id="q3" /> },
  {
    id: "sample-6",
    role: "assistant",
    content: <Fixture id="a3" />,
  },
  { id: "sample-7", role: "user", content: <Fixture id="q4" /> },
  { id: "sample-8", role: "assistant", content: <SampleReply /> },
]

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messagesByLocale[locale]
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [mode, setMode] = useState<Mode>("Auto")
  const [loading, setLoading] = useState(false)
  const [sample, setSample] = useState(false)
  const [showScrollToBottom, setShowScrollToBottom] = useState(true)
  const [updates, setUpdates] = useState(0)
  const [queued, setQueued] = useState<QueuedFollowUp[]>([])
  const [autoSendNext, setAutoSendNext] = useState(false)
  const [steered, setSteered] = useState("")
  const sampleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      clearTimeout(sampleTimer.current)
    },
    [],
  )
  function streamSampleReply() {
    clearTimeout(sampleTimer.current)
    sampleTimer.current = setTimeout(() => setUpdates((count) => count + 1), 140)
  }
  function send(text: string, files: readonly File[]) {
    const content = [text, ...files.map((f) => f.name)].filter(Boolean).join("\n")
    setMessages((prev) => [...prev, { id: String(prev.length), role: "user", content }])
    setLoading(true)
    // Replace this local demonstration with your own backend.
    timer.current = setTimeout(() => {
      const answer = <LocalAnswer mode={mode} content={content} />
      setMessages((prev) => [...prev, { id: String(prev.length), role: "assistant", content: answer }])
      setLoading(false)
    }, 1200)
  }
  function simulateRun() {
    setLoading(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setLoading(false), 5000)
  }
  return (
    <sampleUpdates.Provider value={updates}>
      <div style={{ display: "grid", gap: 8, width: "100%", minWidth: 0 }}>
      {steered ? (
        <p role="status" style={{ margin: 0, color: "var(--limo-muted)", fontSize: 13 }}>
          {copy.steered} {steered}
        </p>
      ) : null}
      <Button size="sm" variant={loading ? "secondary" : "ghost"} onClick={simulateRun}>
        {copy.simulate}
      </Button>
      <AIChat
        messages={messages}
        queuedMessages={queued}
        autoSendNext={autoSendNext}
        onAutoSendNextChange={setAutoSendNext}
        onQueueMessage={(text) =>
          setQueued((current) => [...current, { id: "follow-" + String(current.length + 1), text }])
        }
        onSteerQueued={(id) => {
          const item = queued.find((entry) => entry.id === id)
          if (item) setSteered(item.text)
          setQueued((current) => current.filter((entry) => entry.id !== id))
        }}
        onEditQueued={(id) => setQueued((current) => current.filter((entry) => entry.id !== id))}
        onRemoveQueued={(id) => setQueued((current) => current.filter((entry) => entry.id !== id))}
        emptyState={
          <>
            <AIOrb />
            <strong style={{ fontSize: 20, fontWeight: 550, letterSpacing: "-.035em" }}>
              {copy.welcome}
            </strong>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setSample(true)
                setMessages(sampleMessages)
              }}
            >
              {copy.load}
            </Button>
          </>
        }
        allowAttachments
        showScrollToBottom={showScrollToBottom}
        loading={loading}
        onSend={send}
        onStop={() => {
          clearTimeout(timer.current)
          setLoading(false)
        }}
        actions={
          <>
            <DropdownMenu
              trigger={
                <button type="button" style={{ gap: 6, fontSize: 13, padding: "6px 8px" }}>
                  <Sparkles size={15} />
                  {copy[mode]}
                  <ChevronDown className="limo-menu-chevron" size={13} />
                </button>
              }
              items={(["Auto", "Rewrite", "Summarize"] as const).map((id) => ({ id, label: copy[id] }))}
              onSelect={(id) => setMode(id as Mode)}
            />
            {sample && (
              <>
                <Button autoFocus size="sm" variant="ghost" onClick={streamSampleReply}>
                  {copy.stream}
                </Button>
                <Button
                  size="sm"
                  variant={showScrollToBottom ? "secondary" : "ghost"}
                  iconOnly
                  aria-label={copy.showJump}
                  aria-pressed={showScrollToBottom}
                  onClick={() => setShowScrollToBottom((visible) => !visible)}
                >
                  <ArrowDownToLine size={14} aria-hidden="true" />
                </Button>
              </>
            )}
          </>
        }
      />
      </div>
    </sampleUpdates.Provider>
  )
}
