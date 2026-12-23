import { useLimoLocale, type LimoLocale, ImageCompare } from "@limo-ui/react"

const en = {
  alt: "Boathouse on a mountain lake",
  label: "Compare images",
}
const copy = {
  en,
  "zh-CN": {
    alt: "山间湖泊上的船屋",
    label: "对比图片",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  return (
    <ImageCompare
      before="./photos/lake.jpg"
      after="./photos/lake.jpg"
      alt={m.alt}
      label={m.label}
      monochromeBefore
      defaultValue={41}
    />
  )
}
