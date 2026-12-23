import { createContext, useContext, useState, useRef, useEffect } from "react"
import { AIChat, AIOrb, Button, DropdownMenu, type ChatMessage } from "@limo-ui/react"
import { ArrowDownToLine, ChevronDown, Sparkles } from "lucide-react"

const sampleUpdates = createContext(0)

function SampleReply() {
  const count = useContext(sampleUpdates)
  return (
    <>
      The latest draft keeps the research notes next to the original questions.
      {Array.from({ length: count }, (_, index) => (
        <p key={index}>
          Follow-up detail {index + 1}: keep the sourced passages, note the unresolved questions, and add
          the relevant page references before circulating the draft.
        </p>
      ))}
    </>
  )
}

const sampleMessages: ChatMessage[] = [
  { id: "sample-1", role: "user", content: "What changed in the project brief?" },
  {
    id: "sample-2",
    role: "assistant",
    content:
      "The brief now separates evidence from recommendations. Each recommendation includes the research question it answers and the supporting sources.",
  },
  {
    id: "sample-3",
    role: "user",
    content: "Can we keep the wording of the original questions for reviewers?",
  },
  {
    id: "sample-4",
    role: "assistant",
    content:
      "Yes. The review appendix includes the original wording, a summary of the discussion, and the remaining disagreements. The main brief links to the relevant appendix sections.",
  },
  { id: "sample-5", role: "user", content: "What would help people compare the new and old drafts?" },
  {
    id: "sample-6",
    role: "assistant",
    content:
      "A short change log will show where the structure changed and which decisions still need approval. Keep it near the front so reviewers can find it without scrolling through both drafts.",
  },
  { id: "sample-7", role: "user", content: "Please outline what should go into that change log." },
  { id: "sample-8", role: "assistant", content: <SampleReply /> },
]

export default function Example() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [mode, setMode] = useState("Auto")
  const [loading, setLoading] = useState(false)
  const [sample, setSample] = useState(false)
  const [showScrollToBottom, setShowScrollToBottom] = useState(true)
  const [updates, setUpdates] = useState(0)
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
      const answer =
        mode === "Summarize"
          ? content.split(/\s+/).slice(0, 8).join(" ")
          : mode === "Rewrite"
            ? "Could you help me with " + content.toLowerCase().replace(/[.?!]+$/, "") + "?"
            : "Local preview received your message. Try Rewrite or Summarize for a text transformation."
      setMessages((prev) => [...prev, { id: String(prev.length), role: "assistant", content: answer }])
      setLoading(false)
    }, 1200)
  }
  return (
    <sampleUpdates.Provider value={updates}>
      <AIChat
        messages={messages}
        emptyState={
          <>
            <AIOrb />
            <strong style={{ fontSize: 20, fontWeight: 550, letterSpacing: "-.035em" }}>
              How can I help?
            </strong>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setSample(true)
                setMessages(sampleMessages)
              }}
            >
              Load sample conversation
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
                  {mode}
                  <ChevronDown className="limo-menu-chevron" size={13} />
                </button>
              }
              items={["Auto", "Rewrite", "Summarize"].map((label) => ({ id: label, label }))}
              onSelect={setMode}
            />
            {sample && (
              <>
                <Button autoFocus size="sm" variant="ghost" onClick={streamSampleReply}>
                  Stream sample reply
                </Button>
                <Button
                  size="sm"
                  variant={showScrollToBottom ? "secondary" : "ghost"}
                  iconOnly
                  aria-label="Show jump button"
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
    </sampleUpdates.Provider>
  )
}
