import { Check, Copy } from "lucide-react"
import { useEffect, useState } from "react"

export function CopyButton({ text, label = "Copy code" }: { text: string; label?: string }) {
  const [status, setStatus] = useState("")
  useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => setStatus(""), 2200)
    return () => clearTimeout(timer)
  }, [status])
  return (
    <button
      className="site-btn copy"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setStatus("Copied")
        } catch {
          setStatus("Select and copy manually")
        }
      }}
    >
      {status === "Copied" ? <Check size={15} /> : <Copy size={15} />}
      <span aria-live="polite">{status || label}</span>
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
      </pre>
    </div>
  )
}
