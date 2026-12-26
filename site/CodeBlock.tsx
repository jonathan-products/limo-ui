import { useLimoMotion } from "@limo-ui/react"
import { useLocale } from "./i18n"
import { Check, Copy } from "lucide-react"
import { useEffect, useState } from "react"

export function CopyButton({
  text,
  label,
  showText = false,
}: {
  text: string
  label?: string
  showText?: boolean
}) {
  const { t, text: localize } = useLocale()
  const localizedLabel = label ? localize(label) : t("Copy code")
  const [status, setStatus] = useState("")
  const feedback = useLimoMotion<HTMLSpanElement>(status, {
    preset: status === "Copied" ? "confirm" : "invalid",
    disabled: !status,
  })
  useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => setStatus(""), 2200)
    return () => clearTimeout(timer)
  }, [status])
  return (
    <button
      data-copy-error={status === "Select and copy manually" || undefined}
      className={showText ? "site-btn copy copy-sentence" : "site-btn copy"}
      aria-label={showText ? `${localizedLabel} ${text}` : undefined}
      title={showText ? (status ? localize(status) : localizedLabel) : undefined}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setStatus("Copied")
        } catch {
          setStatus("Select and copy manually")
        }
      }}
    >
      <span ref={feedback} className="copy-icon" aria-hidden>
        {status === "Copied" ? <Check size={15} /> : <Copy size={15} />}
      </span>
      {showText && <span className="copy-value">{text}</span>}
      <span
        className={showText && status !== "Select and copy manually" ? "limo-visually-hidden" : undefined}
        aria-live="polite"
      >
        {showText ? localize(status) : status ? localize(status) : localizedLabel}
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
      <pre lang="en" tabIndex={0}>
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
