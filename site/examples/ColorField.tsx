import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Button, ColorField, Stack } from "@limo-ui/react"
import { useState } from "react"

const en = {
  form: "Theme settings",
  label: "Accent color",
  description: "Used for links in your workspace.",
  save: "Save color",
  reset: "Reset",
  saved: "Saved",
  invalid: "Enter a hex color such as #369 or #336699.",
  required: "Enter a color.",
  unaccepted: "This color has not been accepted.",
  none: "No color selected",
  preview: "Color preview",
}
const messages = {
  en,
  "zh-CN": {
    form: "主题设置",
    label: "强调色",
    description: "用于工作区中的链接。",
    save: "保存颜色",
    reset: "重置",
    saved: "已保存",
    invalid: "请输入十六进制颜色，例如 #369 或 #336699。",
    required: "请输入颜色。",
    unaccepted: "此颜色尚未被接受。",
    none: "未选择颜色",
    preview: "颜色预览",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [saved, setSaved] = useState("")

  return (
    <form
      aria-label={copy.form}
      onSubmit={(event) => {
        event.preventDefault()
        const accent = new FormData(event.currentTarget).get("accent")
        if (typeof accent === "string") setSaved(accent)
      }}
      onReset={() => setSaved("")}
    >
      <Stack gap={3}>
        <ColorField
          label={copy.label}
          messages={{
            invalid: copy.invalid,
            required: copy.required,
            unaccepted: copy.unaccepted,
            noColor: copy.none,
            preview: (color) => copy.preview + " " + color,
          }}
          description={copy.description}
          name="accent"
          defaultValue="#275b92"
          required
        />
        <Stack direction="row" gap={2} wrap>
          <Button type="submit">{copy.save}</Button>
          <Button type="reset" variant="secondary">
            {copy.reset}
          </Button>
        </Stack>
        {saved && (
          <output aria-live="polite">
            {copy.saved} {saved}
          </output>
        )}
      </Stack>
    </form>
  )
}
