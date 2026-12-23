import { useLimoLocale, type LimoLocale, LogExplorer, type LogEntry } from "@limo-ui/react"

const en = {
  title: "Preview build logs",
  started: "Started preview build",
  loaded: "Loaded theme tokens",
  skipped: "Skipping missing optional thumbnail",
  published: "Preview published",
  empty: "No matching logs.",
}
const copy = {
  en,
  "zh-CN": {
    title: "预览构建日志",
    started: "开始预览构建",
    loaded: "已加载主题令牌",
    skipped: "跳过缺失的可选缩略图",
    published: "预览已发布",
    empty: "没有匹配的日志。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const entries: LogEntry[] = [
  { id: "1", time: "09:18:03", level: "info", message: "Started preview build" },
  { id: "2", time: "09:18:04", level: "debug", message: "Loaded theme tokens" },
  { id: "3", time: "09:18:06", level: "warning", message: "Skipping missing optional thumbnail" },
  { id: "4", time: "09:18:07", level: "info", message: "Preview published" },
]

const entryCopy: Readonly<Record<string, keyof typeof en>> = {
  "1": "started",
  "2": "loaded",
  "3": "skipped",
  "4": "published",
}

export default function LogExplorerExample() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  return (
    <LogExplorer
      label={m.title}
      emptyMessage={m.empty}
      entries={entries.map((entry) => {
        const key = entryCopy[entry.id]
        return { ...entry, searchAliases: [en[key], copy["zh-CN"][key]] }
      })}
      renderMessage={(entry) => {
        const key = entryCopy[entry.id]
        return key ? m[key] : entry.message
      }}
    />
  )
}
