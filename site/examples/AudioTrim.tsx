import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { AudioTrim, type TrimRange } from "@limo-ui/react"

const en = { saved: "Trim saved:" }
const messages = { en, "zh-CN": { saved: "剪辑范围已保存：" } } satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [selection, setSelection] = useState<TrimRange>()
  return (
    <div>
      <AudioTrim duration={9} src="./media/roadmap-chime.mp3" onApply={setSelection} />
      {selection && (
        <output>
          {copy.saved} {selection.start.toFixed(2)}–{selection.end.toFixed(2)} s
        </output>
      )}
    </div>
  )
}
