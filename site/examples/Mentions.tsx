import { useState } from "react"
import { useLimoLocale, type LimoLocale, Button, Field, Mentions, type MentionOption } from "@limo-ui/react"

const en = {
  team: "Team message",
  hint: "Type @ to mention a teammate.",
  placeholder: "Ask a teammate to review the draft…",
  preview: "Preview message",
  suggestions: "Mention suggestions",
}
const copy = {
  en,
  "zh-CN": {
    team: "团队消息",
    hint: "输入 @ 提及队友。",
    placeholder: "请队友审查草稿…",
    preview: "预览消息",
    suggestions: "提及建议",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const people = [
  { value: "alice", label: "Alice Chen" },
  { value: "ava", label: "Ava Martin", disabled: true },
  { value: "bastien", label: "Bastien Roche" },
  { value: "maya", label: "Maya Okafor" },
] satisfies readonly MentionOption[]

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [preview, setPreview] = useState("")
  return (
    <form
      style={{ display: "grid", gap: "var(--limo-space-3)" }}
      onSubmit={(event) => {
        event.preventDefault()
        setPreview(String(new FormData(event.currentTarget).get("message") ?? ""))
      }}
    >
      <Field label={m.team} description={m.hint}>
        <Mentions
          name="message"
          rows={3}
          options={people}
          placeholder={m.placeholder}
          suggestionsLabel={m.suggestions}
        />
      </Field>
      <Button type="submit" variant="secondary">
        {m.preview}
      </Button>
      {preview && <output style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>{preview}</output>}
    </form>
  )
}
