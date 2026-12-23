import { DescriptionList, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  english: "English",

  owner: "Owner",
  design: "Design systems",
  language: "Language",
  access: "Access",
  members: "Workspace members",
}
const messages = {
  en,
  "zh-CN": {
    english: "英语",

    owner: "负责人",
    design: "设计系统",
    language: "语言",
    access: "访问权限",
    members: "工作区成员",
  },
} satisfies Record<LimoLocale, typeof en>

export default function DescriptionListExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const items = [
    { id: "owner", term: copy.owner, description: copy.design },
    { id: "language", term: copy.language, description: copy.english },
    { id: "access", term: copy.access, description: copy.members },
  ]
  return <DescriptionList items={items} />
}
