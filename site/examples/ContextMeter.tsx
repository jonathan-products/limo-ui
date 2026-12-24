import { ContextMeter, useLimoLocale, type LimoLocale } from "@limo-ui/react"
const en = { window: "Context window", chat: "Chat", files: "Files", tools: "Tools" }
const messages = {
  en,
  "zh-CN": { window: "上下文窗口", chat: "对话", files: "文件", tools: "工具" },
} satisfies Record<LimoLocale, typeof en>
export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <ContextMeter
      label={copy.window}
      max={128000}
      segments={[
        { id: "chat", label: copy.chat, value: 42300 },
        { id: "files", label: copy.files, value: 21800 },
        { id: "tools", label: copy.tools, value: 12100 },
      ]}
    />
  )
}
