import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Card, ResizablePanels, Text } from "@limo-ui/react"

const en = {
  "Resize file list": "Resize file list",
  Files: "Files",
  Brief: "Brief",
  Preview: "Preview",
  "Project brief": "Project brief",
}
const copy = {
  en,
  "zh-CN": {
    "Resize file list": "调整文件列表大小",
    Files: "文件",
    Brief: "简报",
    Preview: "预览",
    "Project brief": "项目简报",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <ResizablePanels
      label={t("Resize file list")}
      primary={
        <Card>
          <Text size="sm" weight="semibold">
            {t("Files")}
          </Text>
          <Text size="sm">{t("Brief")}</Text>
        </Card>
      }
      secondary={
        <Card>
          <Text size="sm" weight="semibold">
            {t("Preview")}
          </Text>
          <Text size="sm">{t("Project brief")}</Text>
        </Card>
      }
    />
  )
}
