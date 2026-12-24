import { AdaptiveHeight, Button, CommentThread, Textarea } from "@limo-ui/react"
import { ChevronLeft, ChevronRight, Check, CornerDownLeft, LocateFixed, RotateCcw } from "lucide-react"
import { plain, type Block } from "./model"
import type { Words } from "./words"

interface Props {
  block: Block
  index: number
  w: Words
  draft: string
  onDraft: (text: string) => void
  change: (patch: Partial<Block>) => void
  jump: () => void
  navigate?: (direction: number) => void
}
export function Discussion({ block, index, w, draft, onDraft, change, jump, navigate }: Props) {
  const { comments, resolved } = block
  const quote = plain(block, w) || w.write
  const entries = comments.map(({ id, key, body, author }) => ({
    id,
    body: key ? w[key] : body,
    author: author ?? w.you,
  }))
  function post() {
    if (!draft.trim()) return
    change({ comments: [...comments, { id: String(comments.length), body: draft.trim() }] })
    onDraft("")
  }
  return (
    <div className="fn-discussion">
      <div className="fn-thread-top">
        <strong>
          {w.block} {index + 1}
        </strong>
        {navigate && (
          <div className="fn-thread-nav">
            {[-1, 1].map((direction) => (
              <Button
                key={direction}
                aria-label={direction < 0 ? w.prev : w.next}
                title={direction < 0 ? w.prev : w.next}
                size="sm"
                iconOnly
                variant="ghost"
                onClick={() => navigate(direction)}
              >
                {direction < 0 ? <ChevronLeft /> : <ChevronRight />}
              </Button>
            ))}
          </div>
        )}
        {comments.length > 0 && (
          <Button size="sm" variant="ghost" onClick={() => change({ resolved: !resolved })}>
            {resolved ? <RotateCcw /> : <Check />}
            {resolved ? w.reopen : w.resolve}
          </Button>
        )}
      </div>
      <button
        type="button"
        className="fn-quote"
        aria-label={w.jump + " · " + quote}
        title={w.jump}
        onClick={jump}
      >
        <LocateFixed aria-hidden size={15} />
        <span>{quote}</span>
      </button>
      <CommentThread
        label={w.threads}
        emptyLabel={w.none}
        comments={entries.length ? [{ ...entries[0], replies: entries.slice(1) }] : []}
      />
      <AdaptiveHeight>
        {resolved ? (
          <p className="fn-resolved" role="status">
            <Check size={16} />
            {w.resolved}
          </p>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              post()
            }}
          >
            <Textarea
              aria-label={w.reply}
              placeholder={w.reply}
              maxLength={800}
              value={draft}
              onValueChange={onDraft}
              onKeyDown={(event) => {
                if (
                  !event.nativeEvent.isComposing &&
                  event.key === "Enter" &&
                  (event.ctrlKey || event.metaKey)
                ) {
                  event.preventDefault()
                  post()
                }
              }}
            />
            <footer>
              <span>{draft.length} / 800</span>
              <Button type="submit" disabled={!draft.trim()} size="sm">
                {w.post}
                <CornerDownLeft />
              </Button>
            </footer>
          </form>
        )}
      </AdaptiveHeight>
    </div>
  )
}
