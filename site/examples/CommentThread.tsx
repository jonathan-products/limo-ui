import { useState } from "react"
import { CommentThread, type DiscussionComment } from "@limo-ui/react"

export default function Example() {
  const [comments, setComments] = useState<DiscussionComment[]>([
    { id: "initial", author: "Avery Chen", body: "Can we use the same title on the cover?" },
  ])
  return (
    <CommentThread
      comments={comments}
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
