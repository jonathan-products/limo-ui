import { Check, Copy } from "lucide-react"
import { useEffect, useState } from "react"

export function CopyButton({
  text,
  label = "Copy code",
  showText = false,
}: {
  text: string
  label?: string
  showText?: boolean
}) {
  const [status, setStatus] = useState("")
  const manualCopy = "Select and copy manually"
  useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => setStatus(""), 2200)
    return () => clearTimeout(timer)
  }, [status])
  return (
    <button
      data-copy-error={status === manualCopy || undefined}
      className={showText ? "site-btn copy copy-sentence" : "site-btn copy"}
      aria-label={showText ? `${label} ${text}` : undefined}
      title={showText ? status || label : undefined}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setStatus("Copied")
        } catch {
          setStatus(manualCopy)
        }
      }}
    >
      {status === "Copied" ? <Check size={15} /> : <Copy size={15} />}
      {showText && <span className="copy-value">{text}</span>}
      <span
        className={showText && status !== manualCopy ? "limo-visually-hidden" : undefined}
        aria-live="polite"
      >
        {showText ? status : status || label}
      </span>
    </button>
  )
}
export function CodeBlock({ text, label }: { text: string; label: string }) {
  return (
    <div className="code">
      <div>
        {label}
        <CopyButton text={text} />
      </div>
      <pre tabIndex={0}>
        <CodeText text={text} />
      </pre>
    </div>
  )
}

export function CodeText({ text }: { text: string }) {
  return (
    <code>
      {text
        .trim()
        .split(
          /("[^"\n]*"|'[^'\n]*'|\b(?:import|from|export|return|const|function|default|type|if|true|false)\b|\/\/[^\n]*)/g,
        )
        .map((word, i) =>
          i % 2 ? (
            <span key={i} data-token={/["']/.test(word) ? "string" : "keyword"}>
              {word}
            </span>
          ) : (
            word
          ),
        )}
    </code>
  )
}
