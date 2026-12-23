import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { ShareDialog, Button } from "@limo-ui/react"

const en = {
  "the design brief": "the design brief",
  "Choose a role before adding someone to this sample workspace.":
    "Choose a role before adding someone to this sample workspace.",
  Share: "Share",
  Viewer: "Viewer",
  Editor: "Editor",
}
const copy = {
  en,
  "zh-CN": {
    "the design brief": "设计简报",
    "Choose a role before adding someone to this sample workspace.":
      "向此示例工作区添加成员前，请选择角色。",
    Share: "分享",
    Viewer: "查看者",
    Editor: "编辑者",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <ShareDialog
      resource={t("the design brief")}
      description={t("Choose a role before adding someone to this sample workspace.")}
      shareUrl="https://example.com/design-brief"
      onInvite={() => true}
      trigger={<Button variant="secondary">{t("Share")}</Button>}
      roles={[
        { value: "viewer", label: t("Viewer") },
        { value: "editor", label: t("Editor") },
      ]}
    />
  )
}
