import { useState } from "react"
import { useLimoLocale, type LimoLocale, Button, LiveRegion } from "@limo-ui/react"

const en = {
  save: "Save draft",
  revisions: "Draft revisions: ",
}
const copy = {
  en,
  "zh-CN": {
    save: "保存草稿",
    revisions: "草稿修订次数：",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [saves, setSaves] = useState(0)
  return (
    <div>
      <Button variant="secondary" onClick={() => setSaves((count) => count + 1)}>
        {m.save}
      </Button>{" "}
      <LiveRegion>{saves > 0 ? m.revisions + saves : ""}</LiveRegion>
    </div>
  )
}
