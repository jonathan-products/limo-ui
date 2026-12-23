import { FileDropzone, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  description: "Images or PDFs, up to 5 MB each",
}
const messages = {
  en,
  "zh-CN": {
    description: "图片或 PDF，每个文件最大 5 MB",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <FileDropzone
      accept="image/*,.pdf"
      maxFiles={3}
      maxSize={5 * 1024 * 1024}
      description={copy.description}
    />
  )
}
