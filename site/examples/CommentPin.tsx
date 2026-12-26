import { useState } from "react"
import { CommentPin, useLimoLocale, type LimoLocale, type ThreadComment } from "@limo-ui/react"

const en = {
  label: "Cover photo review",
  image: "A wooden boathouse beneath cloud-covered mountains",
  sky: "Can we leave more sky for the headline?",
  dock: "Could we brighten the boathouse a little?",
  water: "Keep this reflection in the mobile crop.",
  you: "You",
}
const labels = {
  en,
  "zh-CN": {
    label: "封面照片评审",
    image: "云雾缭绕的群山下，湖边有一座木屋。",
    sky: "上方能多留些天空，方便放标题吗？",
    dock: "能把湖边的小木屋稍微调亮一点吗？",
    water: "裁切手机版封面时，请保留这片倒影。",
    you: "你",
  },
} satisfies Record<LimoLocale, typeof en>

const notes = [
  { id: "sky", x: 0.23, y: 0.39, author: "Sofia Chen", avatar: "./photos/1494790108377-be9c29b29330.jpg" },
  {
    id: "dock",
    x: 0.76,
    y: 0.75,
    author: "James Wilson",
    avatar: "./photos/1500648767791-00dcc994a43e.jpg",
  },
  { id: "water", x: 0.79, y: 0.83, author: "Mia Reed", avatar: "./photos/1534528741775-53994a69daeb.jpg" },
] as const

export default function Example() {
  const { locale } = useLimoLocale()
  const t = labels[locale]
  const [active, select] = useState<string | null>("sky")
  const [seen, read] = useState(["sky"])
  const [resolved, resolve] = useState<string[]>([])
  const [replies, reply] = useState<Record<string, readonly string[]>>({})
  const threads = notes.map((note) => ({
    ...note,
    body: t[note.id],
    unread: !seen.includes(note.id),
    resolved: resolved.includes(note.id),
    replies: replies[note.id]?.map((body, i): ThreadComment => ({
      id: note.id + "-" + i,
      author: t.you,
      body,
    })),
  }))
  return (
    <CommentPin
      label={t.label}
      threads={threads}
      activeId={active}
      onActiveChange={(id) => {
        select(id)
        if (id) read((prev) => (prev.includes(id) ? prev : [...prev, id]))
      }}
      onReply={(id, body) => reply((prev) => ({ ...prev, [id]: [...(prev[id] ?? []), body] }))}
      onResolvedChange={(id, done) =>
        resolve((prev) => (done ? [...prev, id] : prev.filter((key) => key !== id)))
      }
    >
      <img src="./photos/lake.jpg" alt={t.image} />
    </CommentPin>
  )
}
