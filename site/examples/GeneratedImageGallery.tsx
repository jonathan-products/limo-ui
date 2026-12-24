import { GeneratedImageGallery, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  empty: "No images yet.",

  landscape: "Landscape",
  landAlt: "Still water framed by rocks",
  portrait: "Portrait",
  personAlt: "A person smiling outdoors",
  local: "Local sample images",
}
const messages = {
  en,
  "zh-CN": {
    empty: "暂无图片。",

    landscape: "风景",
    landAlt: "岩石环绕的平静湖水",
    portrait: "人像",
    personAlt: "在户外微笑的人",
    local: "本地示例图片",
  },
} satisfies Record<LimoLocale, typeof en>

export default function GeneratedImageGalleryExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const images = [
    { id: "landscape", title: copy.landscape, alt: copy.landAlt, src: "./photos/lake.jpg" },
    {
      id: "portrait",
      title: copy.portrait,
      alt: copy.personAlt,
      src: "./photos/1494790108377-be9c29b29330.jpg",
    },
  ]
  return <GeneratedImageGallery label={copy.local} images={images} emptyMessage={copy.empty} />
}
