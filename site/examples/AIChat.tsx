import { useState, useRef, useEffect } from "react"
import { AIChat, AIOrb, DropdownMenu, type ChatMessage } from "@limo-ui/react"
import { ChevronDown, Sparkles } from "lucide-react"

export default function Example() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [mode, setMode] = useState("Auto")
  const [loading, setLoading] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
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
    <AIChat
      messages={messages}
      emptyState={
        <>
          <AIOrb />
          <strong style={{ fontSize: 20, fontWeight: 550, letterSpacing: "-.035em" }}>
            How can I help?
          </strong>
        </>
      }
      allowAttachments
      loading={loading}
      onSend={send}
      onStop={() => {
        clearTimeout(timer.current)
        setLoading(false)
      }}
      actions={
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
      }
    />
  )
}
