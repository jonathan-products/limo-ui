import { Heatmap, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  label: "Support messages",
  am: "AM",
  pm: "PM",
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
}
const messages = {
  en,
  "zh-CN": {
    label: "客服消息",
    am: "上午",
    pm: "下午",
    mon: "周一",
    tue: "周二",
    wed: "周三",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <Heatmap
      label={copy.label}
      columns={[copy.am, copy.pm]}
      rows={[
        { label: copy.mon, values: [18, 28] },
        { label: copy.tue, values: [13, 22] },
        { label: copy.wed, values: [31, 11] },
      ]}
    />
  )
}
