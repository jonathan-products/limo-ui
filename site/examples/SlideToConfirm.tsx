import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { SlideToConfirm, Stack, Text } from "@limo-ui/react"

const en = {
  "Archive this sample?": "Archive this sample?",
  Archive: "Archive",
  Cancel: "Cancel",
  "Drag the handle to the other end and release. Tap or press Enter or Space for a confirmation dialog.":
    "Drag the handle to the other end and release. Tap or press Enter or Space for a confirmation dialog.",
  "Slide to archive": "Slide to archive",
  "Samples archived:": "Samples archived:",
  "Sample: Sprint notes": "Sample: Sprint notes",
}
const copy = {
  en,
  "zh-CN": {
    "Archive this sample?": "归档此示例？",
    Archive: "归档",
    Cancel: "取消",
    "Drag the handle to the other end and release. Tap or press Enter or Space for a confirmation dialog.":
      "将滑块拖到另一端并松开。点击或按 Enter 或空格键打开确认对话框。",
    "Slide to archive": "滑动以归档",
    "Samples archived:": "已归档示例：",
    "Sample: Sprint notes": "示例：迭代笔记",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const [count, setCount] = useState(0)
  return (
    <Stack gap={2} style={{ width: "100%" }}>
      <SlideToConfirm
        confirmTitle={t("Archive this sample?")}
        confirmLabel={t("Archive")}
        cancelLabel={t("Cancel")}
        instructions={t(
          "Drag the handle to the other end and release. Tap or press Enter or Space for a confirmation dialog.",
        )}
        onConfirm={() => setCount((value) => value + 1)}
      >
        {t("Slide to archive")}
      </SlideToConfirm>
      <Text role="status" size="sm" tone="muted">
        {count ? t("Samples archived:") + " " + count : t("Sample: Sprint notes")}
      </Text>
    </Stack>
  )
}
