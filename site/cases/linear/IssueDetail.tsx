import { ActivityTimeline, Button, Textarea } from "@limo-ui/react"
import { ArrowUp, ChevronDown, ChevronUp, X } from "lucide-react"
import { type RefObject } from "react"
import { AdaptiveHeight } from "../../../src/AdaptiveHeight"
import { IssueFields } from "./IssueFields"
import { Project } from "./IssueList"
import type { Issue, Properties } from "./issues"

interface DetailProps {
  issue: Issue
  rows: Issue[]
  message: string
  setMessage: (value: string) => void
  heading: RefObject<HTMLHeadingElement | null>
  close: () => void
  open: (issue: Issue) => void
  update: (change: Properties | string) => void
}
const dateFormat = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
})

export function IssueDetail({
  issue,
  rows,
  heading,
  close,
  open,
  update,
  message,
  setMessage,
}: DetailProps) {
  const index = rows.indexOf(issue)
  const history = issue.history.map(({ date, ...entry }, i) => ({
    ...entry,
    id: String(issue.history.length - i),
    dateTime: new Date(date).toISOString(),
    timeLabel: dateFormat.format(date),
  }))
  return (
    <section className="relay-detail" aria-label="Issue details">
      <header>
        <span>{issue.id}</span>
        <Button
          iconOnly
          variant="ghost"
          size="sm"
          aria-label="Previous issue"
          disabled={index <= 0}
          onClick={() => open(rows[index - 1])}
        >
          <ChevronUp size={16} />
        </Button>
        <Button
          iconOnly
          variant="ghost"
          size="sm"
          aria-label="Next issue"
          disabled={index < 0 || index === rows.length - 1}
          onClick={() => open(rows[index + 1])}
        >
          <ChevronDown size={16} />
        </Button>
        <Button iconOnly variant="ghost" size="sm" aria-label="Close details" onClick={close}>
          <X size={16} />
        </Button>
      </header>
      <div className="relay-scroll" key={issue.id}>
        <AdaptiveHeight>
          <Project name={issue.project} />
          <h2 tabIndex={-1} ref={heading}>
            {issue.title}
          </h2>
          {issue.description && <p>{issue.description}</p>}
          <IssueFields value={issue} onChange={update} />
          {index === -1 && <p role="status">This issue is outside the current view.</p>}
          <h3>Activity</h3>
          <ActivityTimeline items={history} />
        </AdaptiveHeight>
      </div>
      <Comment key={"comment-" + issue.id} message={message} setMessage={setMessage} post={update} />
    </section>
  )
}

function Comment({
  post,
  message,
  setMessage,
}: Pick<DetailProps, "message" | "setMessage"> & { post: (text: string) => void }) {
  return (
    <form
      className="relay-comment"
      onSubmit={(event) => {
        event.preventDefault()
        if (message.trim()) {
          post(message.trim())
          setMessage("")
        }
      }}
    >
      <Textarea
        aria-label="Comment"
        value={message}
        onValueChange={setMessage}
        rows={2}
        maxLength={1500}
        placeholder="Add a comment…"
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
            event.preventDefault()
            event.currentTarget.form?.requestSubmit()
          }
        }}
      />
      <Button
        type="submit"
        variant="accent"
        size="sm"
        iconOnly
        aria-label="Post comment"
        disabled={!message.trim()}
      >
        <ArrowUp size={16} />
      </Button>
    </form>
  )
}
