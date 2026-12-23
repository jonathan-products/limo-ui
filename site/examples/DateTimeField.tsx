import { useState } from "react"
import { Button, DateTimeField, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  handoff: "Handoff time",
  description: "Use warehouse time on February 29, 09:00–17:00.",
  confirm: "Confirm handoff",
  reset: "Reset",
}
const messages = {
  en,
  "zh-CN": {
    handoff: "交接时间",
    description: "使用仓库当地时间：2 月 29 日 09:00–17:00。",
    confirm: "确认交接",
    reset: "重置",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [handoffTime, setHandoffTime] = useState("")

  return (
    <form
      style={{ display: "grid", gap: "var(--limo-space-3)" }}
      onSubmit={(event) => {
        event.preventDefault()
        setHandoffTime(String(new FormData(event.currentTarget).get("handoffTime") ?? ""))
      }}
      onReset={({ nativeEvent }) => {
        // A later listener on the document can still cancel the native reset.
        setTimeout(() => {
          if (!nativeEvent.defaultPrevented) setHandoffTime("")
        }, 0)
      }}
    >
      <DateTimeField
        label={copy.handoff}
        description={copy.description}
        name="handoffTime"
        defaultValue="2028-02-29T09:00"
        min="2028-02-29T09:00"
        max="2028-02-29T17:00"
        step={900}
        required
      />
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)" }}>
        <Button type="submit">{copy.confirm}</Button>
        <Button type="reset" variant="secondary">
          {copy.reset}
        </Button>
      </div>
      {handoffTime && (
        <output>
          {copy.handoff}: {handoffTime}
        </output>
      )}
    </form>
  )
}
