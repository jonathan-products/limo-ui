import { useState } from "react"
import { Button, ContextMenu, useLimoLocale, type LimoLocale } from "@limo-ui/react"
const en = {
  initial: "Cover image",
  pin: "Pin asset",
  hide: "Hide asset",
  pinned: "Cover image · pinned",
  hidden: "Cover image · hidden",
}
const messages = {
  en,
  "zh-CN": {
    initial: "封面图片",
    pin: "固定素材",
    hide: "隐藏素材",
    pinned: "封面图片 · 已固定",
    hidden: "封面图片 · 已隐藏",
  },
} satisfies Record<LimoLocale, typeof en>
export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [state, setState] = useState<"initial" | "pinned" | "hidden">("initial")
  return (
    <ContextMenu
      items={[
        { id: "pinned", label: copy.pin },
        { id: "hidden", label: copy.hide },
      ]}
      onSelect={(id) => setState(id === "pinned" ? "pinned" : "hidden")}
    >
      <Button variant="secondary">{copy[state]}</Button>
    </ContextMenu>
  )
}
