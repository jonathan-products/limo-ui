import { useLimoLocale, type LimoLocale, ToastProvider, useToast, Button } from "@limo-ui/react"
const en = {
  "Changes saved": "Changes saved",
  "Show toast": "Show toast",
  "Dismiss notification": "Dismiss notification",
}
const copy = {
  en,
  "zh-CN": {
    "Changes saved": "已保存更改",
    "Show toast": "显示通知",
    "Dismiss notification": "关闭通知",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

function Notify() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const toast = useToast()
  return (
    <Button onClick={() => toast.add({ title: t("Changes saved"), tone: "success" })}>
      {t("Show toast")}
    </Button>
  )
}
export default function Example() {
  const { locale } = useLimoLocale()
  return (
    <ToastProvider closeLabel={copy[locale]["Dismiss notification"]}>
      <Notify />
    </ToastProvider>
  )
}
