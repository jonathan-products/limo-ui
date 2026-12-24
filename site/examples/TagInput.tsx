import { useState } from "react"
import { useLimoLocale, type LimoLocale, TagInput } from "@limo-ui/react"

const en = {
  "Project topics": "Project topics",
  Design: "Design",
  Research: "Research",
  "Add a topic": "Add a topic",
  "Add tag": "Add tag",
}
const copy = {
  en,
  "zh-CN": {
    "Project topics": "项目主题",
    Design: "设计",
    Research: "研究",
    "Add a topic": "添加主题",
    "Add tag": "添加标签",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [tags, setTags] = useState<{ text: string; fixture?: "Design" | "Research" }[]>([
    { text: "Design", fixture: "Design" },
    { text: "Research", fixture: "Research" },
  ])
  const authored = new Set(tags.filter((tag) => !tag.fixture).map((tag) => tag.text))
  const display = tags.map((tag) => {
    if (!tag.fixture) return tag.text
    const visible = t(tag.fixture)
    // Do not collapse an authored tag into a translated fixture with the same display text.
    return authored.has(visible) ? copy[locale === "en" ? "zh-CN" : "en"][tag.fixture] : visible
  })
  return (
    <>
      <TagInput
        label={t("Project topics")}
        value={display}
        onValueChange={(values) => {
          const seen = new Set<string>()
          const next = values
            .map((value) => tags[display.indexOf(value)] ?? { text: value })
            .filter((tag) => {
              if (seen.has(tag.text)) return false
              seen.add(tag.text)
              return true
            })
          setTags(next)
        }}
        addLabel={t("Add tag")}
        removeLabel={(tag) => (locale === "zh-CN" ? `移除 ${tag}` : `Remove ${tag}`)}
        maxTags={6}
        placeholder={t("Add a topic")}
        maxLength={30}
      />
      {/* The displayed fixture labels can change language; the submitted data cannot. */}
      {tags.map((tag) => (
        <input key={tag.text} type="hidden" name="topic" value={tag.text} />
      ))}
    </>
  )
}
