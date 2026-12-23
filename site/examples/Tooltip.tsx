import { Bold, Italic, Underline } from "lucide-react"
import { useState } from "react"
import {
  useLimoLocale,
  type LimoLocale,
  Button,
  Stack,
  Text,
  Tooltip,
  TooltipProvider,
} from "@limo-ui/react"

const formats = [
  { key: "bold", label: "Bold", description: "Make text bold", Icon: Bold },
  { key: "italic", label: "Italic", description: "Make text italic", Icon: Italic },
  { key: "underline", label: "Underline", description: "Underline text", Icon: Underline, delay: 100 },
] as const

const en = {
  "Save this page to your reading list": "Save this page to your reading list",
  Saved: "Saved",
  Bookmark: "Bookmark",
  "Text formatting": "Text formatting",
  Bold: "Bold",
  Italic: "Italic",
  Underline: "Underline",
  "Make text bold": "Make text bold",
  "Make text italic": "Make text italic",
  "Underline text": "Underline text",
  "Reading list": "Reading list",
}
const copy = {
  en,
  "zh-CN": {
    "Save this page to your reading list": "将此页面保存到阅读列表",
    Saved: "已保存",
    Bookmark: "添加书签",
    "Text formatting": "文本格式",
    Bold: "加粗",
    Italic: "斜体",
    Underline: "下划线",
    "Make text bold": "加粗文本",
    "Make text italic": "将文本设为斜体",
    "Underline text": "为文本添加下划线",
    "Reading list": "阅读列表",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [saved, setSaved] = useState(false)
  const [formatting, setFormatting] = useState({ bold: false, italic: false, underline: false })
  return (
    <Stack align="start">
      <Tooltip
        content={t("Save this page to your reading list")}
        trigger={
          <Button variant="secondary" onClick={() => setSaved(!saved)}>
            {saved ? t("Saved") : t("Bookmark")}
          </Button>
        }
      />
      <TooltipProvider delay={500}>
        <Stack direction="row" gap={1} role="group" aria-label={t("Text formatting")}>
          {formats.map(({ key, label, description, Icon, ...timing }) => (
            <Tooltip
              key={key}
              {...timing}
              content={t(description)}
              trigger={
                <Button
                  iconOnly
                  variant={formatting[key] ? "secondary" : "ghost"}
                  aria-label={t(label)}
                  aria-pressed={formatting[key]}
                  onClick={() => setFormatting((previous) => ({ ...previous, [key]: !previous[key] }))}
                >
                  <Icon size={16} aria-hidden />
                </Button>
              }
            />
          ))}
        </Stack>
      </TooltipProvider>
      <Text
        size="sm"
        style={{
          fontWeight: formatting.bold ? 700 : undefined,
          fontStyle: formatting.italic ? "italic" : undefined,
          textDecoration: formatting.underline ? "underline" : undefined,
        }}
      >
        {t("Reading list")}
      </Text>
    </Stack>
  )
}
