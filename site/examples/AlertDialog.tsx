import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { AlertDialog, Button } from "@limo-ui/react"

const en = {
  trigger: "Discard draft",
  title: "Discard this draft?",
  desc: "The current draft will be cleared.",
  discard: "Discard",
  cancel: "Cancel",
  done: "The demo draft has already been cleared.",
  draft: "Draft: Welcome to the team",
}
const messages = {
  en,
  "zh-CN": {
    trigger: "放弃草稿",
    title: "要放弃此草稿吗？",
    desc: "当前草稿将被清除。",
    discard: "放弃",
    cancel: "取消",
    done: "演示草稿已清除。",
    draft: "草稿：欢迎加入团队",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [discarded, setDiscarded] = useState(false)
  return (
    <AlertDialog
      trigger={<Button variant="secondary">{copy.trigger}</Button>}
      title={copy.title}
      description={copy.desc}
      confirmLabel={copy.discard}
      cancelLabel={copy.cancel}
      onConfirm={() => setDiscarded(true)}
    >
      {discarded ? copy.done : copy.draft}
    </AlertDialog>
  )
}
