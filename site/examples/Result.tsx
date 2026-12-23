import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { Button, Result, Select, type ResultStatus } from "@limo-ui/react"

const en = {
  "Export stopped": "Export stopped",
  "The workspace connection was interrupted.": "The workspace connection was interrupted.",
  "Your files remain in the workspace.": "Your files remain in the workspace.",
  "Retry export": "Retry export",
  "Export needs review": "Export needs review",
  "Two files were skipped because they could not be read.":
    "Two files were skipped because they could not be read.",
  "The other 18 files are ready.": "The other 18 files are ready.",
  "Retry exporting the files skipped in the original workspace export":
    "Retry exporting the files skipped in the original workspace export",
  "Export queued": "Export queued",
  "Your workspace export will start after the current task.":
    "Your workspace export will start after the current task.",
  "You can check the export again from this page.": "You can check the export again from this page.",
  "Check export": "Check export",
  "Export ready": "Export ready",
  "All 20 files were collected.": "All 20 files were collected.",
  "Workspace archive · 2.4 MB": "Workspace archive · 2.4 MB",
  "Reset example": "Reset example",
  "Error outcome": "Error outcome",
  "Warning outcome": "Warning outcome",
  "Information outcome": "Information outcome",
  "Success outcome": "Success outcome",
  "Example outcome": "Example outcome",
  Error: "Error",
  Warning: "Warning",
  Information: "Information",
  Success: "Success",
}
const copy = {
  en,
  "zh-CN": {
    "Export stopped": "导出已停止",
    "The workspace connection was interrupted.": "工作区连接中断。",
    "Your files remain in the workspace.": "文件仍保留在工作区。",
    "Retry export": "重试导出",
    "Export needs review": "导出需要评审",
    "Two files were skipped because they could not be read.": "两个文件无法读取，已跳过。",
    "The other 18 files are ready.": "其余 18 个文件已准备就绪。",
    "Retry exporting the files skipped in the original workspace export":
      "重试导出原工作区导出任务中跳过的文件",
    "Export queued": "导出已排队",
    "Your workspace export will start after the current task.": "工作区导出将在当前任务完成后开始。",
    "You can check the export again from this page.": "你可以在此页面再次查看导出状态。",
    "Check export": "查看导出",
    "Export ready": "导出就绪",
    "All 20 files were collected.": "已收集全部 20 个文件。",
    "Workspace archive · 2.4 MB": "工作区归档 · 2.4 MB",
    "Reset example": "重置示例",
    "Error outcome": "错误结果",
    "Warning outcome": "警告结果",
    "Information outcome": "信息结果",
    "Success outcome": "成功结果",
    "Example outcome": "示例结果",
    Error: "错误",
    Warning: "警告",
    Information: "信息",
    Success: "成功",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const outcomes = {
    error: {
      title: t("Export stopped"),
      description: t("The workspace connection was interrupted."),
      details: t("Your files remain in the workspace."),
      action: t("Retry export"),
    },
    warning: {
      title: t("Export needs review"),
      description: t("Two files were skipped because they could not be read."),
      details: t("The other 18 files are ready."),
      action: t("Retry exporting the files skipped in the original workspace export"),
    },
    info: {
      title: t("Export queued"),
      description: t("Your workspace export will start after the current task."),
      details: t("You can check the export again from this page."),
      action: t("Check export"),
    },
    success: {
      title: t("Export ready"),
      description: t("All 20 files were collected."),
      details: t("Workspace archive · 2.4 MB"),
      action: t("Reset example"),
    },
  }

  const options = [
    { value: "error", label: t("Error outcome") },
    { value: "warning", label: t("Warning outcome") },
    { value: "info", label: t("Information outcome") },
    { value: "success", label: t("Success outcome") },
  ] as const
  const [status, setStatus] = useState<ResultStatus>("error")
  const { title, description, details, action } = outcomes[status]

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-3)", width: "100%" }}>
      <Select
        aria-label={t("Example outcome")}
        options={options}
        value={status}
        onValueChange={(value) => {
          const option = options.find((option) => option.value === value)
          if (option) setStatus(option.value)
        }}
      />
      <Result
        title={title}
        description={description}
        details={details}
        status={status}
        statusLabel={t(
          status === "error"
            ? "Error"
            : status === "warning"
              ? "Warning"
              : status === "info"
                ? "Information"
                : "Success",
        )}
        actions={
          <Button onClick={() => setStatus(status === "success" ? "error" : "success")}>{action}</Button>
        }
      />
    </div>
  )
}
