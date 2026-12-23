import { EmojiPicker, useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"

const glyphs = ["😀", "🤔", "💙", "👍", "🙌", "🎉", "👏", "✨", "👀", "🚀", "✅", "💡"] as const
const en = {
  reaction: "Add reaction",
  search: "Search emoji",
  empty: "No matching emoji",
  labels: [
    "Grinning face",
    "Thinking face",
    "Blue heart",
    "Thumbs up",
    "Raised hands",
    "Party popper",
    "Clapping hands",
    "Sparkles",
    "Eyes",
    "Rocket",
    "Check mark",
    "Light bulb",
  ],
  keywords: [
    ["happy", "smile"],
    ["hmm", "question"],
    ["love"],
    ["agree", "like"],
    ["thanks", "celebrate"],
    [],
    ["applause", "bravo"],
    ["stars", "magic"],
    ["look", "watch"],
    ["launch", "ship"],
    ["done", "yes"],
    ["idea", "insight"],
  ],
}
const messages = {
  en,
  "zh-CN": {
    reaction: "添加表情反应",
    search: "搜索表情",
    empty: "未找到匹配的表情",
    labels: [
      "笑脸",
      "思考脸",
      "蓝心",
      "点赞",
      "举双手",
      "庆祝礼花",
      "鼓掌",
      "闪光",
      "眼睛",
      "火箭",
      "勾选标记",
      "灯泡",
    ],
    keywords: [
      ["开心", "微笑"],
      ["疑问", "思考"],
      ["喜欢", "爱"],
      ["赞同", "喜欢"],
      ["感谢", "庆祝"],
      [],
      ["掌声", "精彩"],
      ["星星", "魔法"],
      ["查看", "观察"],
      ["发布", "上线"],
      ["完成", "是"],
      ["创意", "灵感"],
    ],
  },
} satisfies Record<LimoLocale, typeof en>
export default function EmojiPickerExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const options = glyphs.map((glyph, i) => ({ glyph, label: copy.labels[i], keywords: copy.keywords[i] }))
  const [selected, setSelected] = useState<string>()
  const emoji = options.find(({ glyph }) => glyph === selected)
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--limo-space-3)", flexWrap: "wrap" }}>
      <EmojiPicker
        label={copy.reaction}
        emoji={options}
        searchLabel={copy.search}
        emptyMessage={copy.empty}
        onSelect={({ glyph }) => setSelected(glyph)}
      />
      {emoji && <output aria-label={emoji.label}>{emoji.glyph}</output>}
    </div>
  )
}
