import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { BottomSheet, Button } from "@limo-ui/react"

const en = {
  title: "Share access",
  private: "Private",
  workspace: "Workspace access",
  share: "Share with workspace",
}
const messages = {
  en,
  "zh-CN": {
    title: "共享访问权限",
    private: "仅自己可见",
    workspace: "工作区可访问",
    share: "与工作区共享",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [open, setOpen] = useState(false)
  const [share, setShare] = useState("Private")
  return (
    <BottomSheet
      title={copy.title}
      open={open}
      onOpenChange={setOpen}
      trigger={<Button variant="secondary">{share === "Private" ? copy.private : copy.workspace}</Button>}
    >
      <Button
        onClick={() => {
          setShare("Workspace access")
          setOpen(false)
        }}
      >
        {copy.share}
      </Button>
    </BottomSheet>
  )
}
