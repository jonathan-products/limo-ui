import { CopyButton, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  copy: "Copy install command",
}
const messages = {
  en,
  "zh-CN": {
    copy: "复制安装命令",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return <CopyButton text="npm install @limo-ui/react">{copy.copy}</CopyButton>
}
