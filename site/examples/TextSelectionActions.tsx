import { useState } from "react"
import { useLimoLocale, type LimoLocale, TextSelectionActions } from "@limo-ui/react"

const en = {
  Quote: "Quote",
  "Selection actions": "Selection actions",
  "Select a phrase in this response to quote it in your next message.":
    "Select a phrase in this response to quote it in your next message.",
}
const copy = {
  en,
  "zh-CN": {
    Quote: "引用",
    "Selection actions": "选中文本操作",
    "Select a phrase in this response to quote it in your next message.":
      "选中此回复中的短语，即可在下一条消息中引用。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [quote, setQuote] = useState("")
  return (
    <div className="limo-prompt-stack">
      <TextSelectionActions
        label={t("Selection actions")}
        actions={[{ id: "quote", label: t("Quote"), onSelect: setQuote }]}
      >
        <p>{t("Select a phrase in this response to quote it in your next message.")}</p>
      </TextSelectionActions>
      {quote && <output>“{quote}”</output>}
    </div>
  )
}
