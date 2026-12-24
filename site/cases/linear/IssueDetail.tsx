import { historyTitle, useLinearLocale } from "./locale"
import { AdaptiveHeight, ActivityTimeline, Checkbox, Button, Textarea } from "@limo-ui/react"
import { ArrowUp, ChevronDown, ChevronUp, X, Pencil, Star, CircleCheck, Undo2 } from "lucide-react"
import { type RefObject } from "react"
import { IssueFields, StatusMark } from "./IssueFields"
import { Project } from "./IssueList"
import type { Issue, Change } from "./issues"

interface DetailProps {
  favorite: () => void
  edit: () => void
  finish: () => void
  pin: () => void
  issue: Issue
  rows: Issue[]
  message: string
  setMessage: (value: string) => void
  heading: RefObject<HTMLHeadingElement | null>
  close: () => void
  open: (issue: Issue) => void
  update: (change: Change) => void
}
export function IssueDetail({
  issue,
  edit,
  favorite,
  finish,
  pin,
  rows,
  heading,
  close,
  open,
  update,
  message,
  setMessage,
}: DetailProps) {
  const { t, text, locale, field } = useLinearLocale()
  const dateFormat = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
  const index = rows.indexOf(issue)
  const history = issue.history.map(({ date, ...entry }, i) => ({
    ...entry,
    title: historyTitle(locale, entry.title),
    details:
      entry.title === "You reopened a checklist item" || entry.title === "You completed a checklist item"
        ? text(entry.details ?? "")
        : entry.details,
    id: String(issue.history.length - i),
    dateTime: new Date(date).toISOString(),
    timeLabel: dateFormat.format(date),
  }))
  return (
    <section className="relay-detail" onFocusCapture={pin} aria-label={t("Issue details")}>
      <header>
        <span>
          <StatusMark status={issue.status} />
          {issue.id}
        </span>
        <Button
          variant="ghost"
          iconOnly
          size="sm"
          onClick={favorite}
          aria-label={t(issue.favorite ? "Remove from favorites" : "Add to favorites")}
          title={t(issue.favorite ? "Remove from favorites" : "Add to favorites")}
        >
          <Star size={16} fill={issue.favorite ? "currentColor" : "none"} />
        </Button>
        <Button
          variant="ghost"
          iconOnly
          size="sm"
          onClick={edit}
          aria-label={t("Edit issue")}
          title={t("Edit issue (E)")}
        >
          <Pencil size={15} />
        </Button>
        <Button
          iconOnly
          variant="ghost"
          size="sm"
          aria-label={t("Previous issue")}
          disabled={index <= 0}
          onClick={() => open(rows[index - 1])}
        >
          <ChevronUp size={16} />
        </Button>
        <Button
          iconOnly
          variant="ghost"
          size="sm"
          aria-label={t("Next issue")}
          disabled={index < 0 || index === rows.length - 1}
          onClick={() => open(rows[index + 1])}
        >
          <ChevronDown size={16} />
        </Button>
        <Button iconOnly variant="ghost" size="sm" aria-label={t("Close details")} onClick={close}>
          <X size={16} />
        </Button>
      </header>
      <div className="relay-scroll" key={issue.id}>
        <AdaptiveHeight>
          <div className="relay-context">
            <Project name={issue.project} />
            {issue.label && (
              <span className="relay-label" data-label={issue.label}>
                {text(issue.label)}
              </span>
            )}
            <Button size="sm" variant="secondary" onClick={finish}>
              {issue.status === "Done" ? (
                <>
                  <Undo2 size={14} />
                  {t("Reopen issue")}
                </>
              ) : (
                <>
                  <CircleCheck size={15} />
                  {t("Mark done")}
                </>
              )}
            </Button>
          </div>
          <h2 tabIndex={-1} ref={heading}>
            {field(issue, "title")}
          </h2>
          {issue.description && <p>{field(issue, "description")}</p>}
          <div className="relay-properties">
            <IssueFields value={issue} onChange={update} />
          </div>
          {issue.steps && (
            <div className="relay-checklist">
              <h3>
                {t("Checklist")}{" "}
                <span>
                  {issue.steps.filter((item) => item.done).length} / {issue.steps.length}
                </span>
              </h3>
              {issue.steps.map((step, index) => (
                <Checkbox
                  key={step.text}
                  checked={step.done}
                  label={<span data-done={step.done}>{text(step.text)}</span>}
                  onCheckedChange={() => update({ step: index })}
                />
              ))}
            </div>
          )}
          {index === -1 && <p role="status">{t("This issue is outside the current view.")}</p>}
          <h3>
            {t("Activity")} <span>{history.length}</span>
          </h3>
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
  const { t } = useLinearLocale()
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
        aria-label={t("Comment")}
        value={message}
        onValueChange={setMessage}
        rows={2}
        maxLength={1500}
        placeholder={t("Add a comment…")}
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
        aria-label={t("Post comment")}
        disabled={!message.trim()}
      >
        <ArrowUp size={16} />
      </Button>
    </form>
  )
}
