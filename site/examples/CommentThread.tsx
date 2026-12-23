import { useState } from "react"
import { CommentThread, useLimoLocale, type LimoLocale, type DiscussionComment } from "@limo-ui/react"

const messages = {
  en: {
    label: "Comments",
    empty: "No comments yet",
    seed: "Can we use the same title on the cover?",
    you: "You",
  },
  "zh-CN": { label: "评论", empty: "暂无评论", seed: "我们可以在封面上使用相同的标题吗？", you: "你" },
} satisfies Record<LimoLocale, { label: string; empty: string; seed: string; you: string }>

const initialBody = messages.en.seed

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [comments, setComments] = useState<DiscussionComment[]>([
    { id: "initial", author: "Avery Chen", body: initialBody },
  ])
  const localized = comments.map((comment) => ({
    ...comment,
    body: comment.id === "initial" ? copy.seed : comment.body,
    author: comment.id === "initial" ? comment.author : copy.you,
    replies: comment.replies?.map((reply) => ({ ...reply, author: copy.you })),
  }))
  return (
    <CommentThread
      comments={localized}
      label={copy.label}
      emptyLabel={copy.empty}
      onComment={(body, replyId) => {
        const comment = { id: String(Date.now()), author: "You", body }
        setComments((previous) =>
          replyId
            ? previous.map((parent) =>
                parent.id === replyId
                  ? { ...parent, replies: [...(parent.replies ?? []), comment] }
                  : parent,
              )
            : [...previous, comment],
        )
      }}
    />
  )
}
