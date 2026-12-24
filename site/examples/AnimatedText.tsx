import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { AnimatedText, Button } from "@limo-ui/react"
import { RotateCcw } from "lucide-react"

const en = { text: "Great design is in the details.", highlight: "details.", replay: "Replay" }
const messages = {
  en,
  "zh-CN": { text: "优秀设计 藏在 细节里。", highlight: "细节里。", replay: "重播" },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [run, setRun] = useState(0)
  return (
    <div style={{ textAlign: "center" }}>
      <p
        style={{
          fontSize: 30,
          fontWeight: 500,
          lineHeight: 1.26,
          letterSpacing: "-.045em",
          maxWidth: 245,
          margin: "15px auto 20px",
        }}
      >
        <AnimatedText key={run} text={copy.text} highlight={[copy.highlight]} />
      </p>
      <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
        <RotateCcw size={13} />
        {copy.replay}
      </Button>
    </div>
  )
}
