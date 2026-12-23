import { useState } from "react"
import { Button, DurationField, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  budget: "Render budget",
  time: "Render time",
  description: "Estimate the time this render can use.",
  reserve: "Reserve time",
  reset: "Reset",
  reservation: "Render reservation",
  minutes: "minutes reserved",
}
const messages = {
  en,
  "zh-CN": {
    budget: "渲染预算",
    time: "渲染时长",
    description: "估算本次渲染可使用的时长。",
    reserve: "预留时间",
    reset: "重置",
    reservation: "渲染时间预留",
    minutes: "分钟已预留",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [reservedMinutes, setReservedMinutes] = useState("")
  return (
    <form
      aria-label={copy.budget}
      style={{ display: "grid", gap: "var(--limo-space-3)", inlineSize: "min(100%, 22rem)" }}
      onSubmit={(event) => {
        event.preventDefault()
        setReservedMinutes(String(new FormData(event.currentTarget).get("minutes") ?? ""))
      }}
      onReset={({ nativeEvent }) => {
        setTimeout(() => {
          if (!nativeEvent.defaultPrevented) setReservedMinutes("")
        }, 0)
      }}
    >
      <DurationField
        label={copy.time}
        name="minutes"
        defaultValue={95}
        max={2880}
        step={5}
        description={copy.description}
        required
      />
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)" }}>
        <Button type="submit">{copy.reserve}</Button>
        <Button type="reset" variant="secondary">
          {copy.reset}
        </Button>
      </div>
      {reservedMinutes && (
        <output aria-label={copy.reservation}>
          {reservedMinutes} {copy.minutes}
        </output>
      )}
    </form>
  )
}
