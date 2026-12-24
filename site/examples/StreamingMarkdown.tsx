import { useEffect, useState } from "react"
import { useLimoLocale, type LimoLocale, Button, StreamingMarkdown } from "@limo-ui/react"

const reply = [
  "### Review notes",
  "Start with the **keyboard path** before adjusting the interaction details.",
  "- Check focus after closing the dialog.\n- Confirm the settings persist.",
  "> Record issues with the exact component and interaction.",
].join("\n\n")

const en = {
  "Replay stream": "Replay stream",
  "Markdown response": "Markdown response",
}
const copy = {
  en,
  "zh-CN": {
    "Replay stream": "重放流式输出",
    "Markdown response": "Markdown 回复",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const localized =
    locale === "zh-CN"
      ? [
          "### 审查笔记",
          "先检查 **键盘操作路径**，再调整交互细节。",
          "- 检查关闭对话框后的焦点。\n- 确认设置会持久保存。",
          "> 记录问题对应的具体组件和交互操作。",
        ].join("\n\n")
      : reply
  const [shown, setShown] = useState(reply.length)
  const streaming = shown < reply.length
  useEffect(() => {
    if (!streaming) return
    const timer = window.setInterval(() => setShown((length) => Math.min(length + 8, reply.length)), 65)
    return () => window.clearInterval(timer)
  }, [streaming])
  return (
    <div className="limo-prompt-stack">
      <Button size="sm" variant="secondary" onClick={() => setShown(0)} disabled={streaming}>
        {t("Replay stream")}
      </Button>
      <StreamingMarkdown
        label={t("Markdown response")}
        markdown={localized.slice(0, Math.floor((shown / reply.length) * localized.length))}
        streaming={streaming}
      />
    </div>
  )
}
