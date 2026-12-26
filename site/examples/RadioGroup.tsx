import { Card, RadioGroup, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  visibility: "Visibility",
  private: "Private",
  privateHint: "Only you can open this file.",
  team: "Team only",
  teamHint: "Anyone in this workspace can view it.",
  public: "Public",
  publicHint: "Anyone with the link can view it.",
}
const copy = {
  en,
  "zh-CN": {
    visibility: "可见范围",
    private: "私有",
    privateHint: "只有你可以打开此文件。",
    team: "仅团队",
    teamHint: "工作区成员均可查看。",
    public: "公开",
    publicHint: "任何拥有链接的人均可查看。",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = copy[locale]
  return (
    <Card>
      <RadioGroup
        aria-label={t.visibility}
        defaultValue="private"
        options={[
          { value: "private", label: t.private, description: t.privateHint },
          { value: "team", label: t.team, description: t.teamHint },
          { value: "public", label: t.public, description: t.publicHint },
        ]}
      />
    </Card>
  )
}
