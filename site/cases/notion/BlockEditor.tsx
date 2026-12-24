import {
  AdaptiveHeight,
  Button,
  Checkbox,
  Dialog,
  DropdownMenu,
  Input,
  RichTextEditor,
  Select,
  SuggestedEditReview,
  type RichTextRun,
} from "@limo-ui/react"
import {
  ArrowUp,
  ArrowDown,
  GripVertical,
  Plus,
  MessageSquare,
  Heading2,
  Text,
  SquareCheck,
  Lightbulb,
  Sparkles,
  X,
} from "lucide-react"
import { useState } from "react"
import { plain, rewrite, runs, taskName, team, type Block, type Task } from "./model"
import type { Words } from "./words"

export function TaskDialog({
  w,
  task,
  context,
  close,
  save,
}: {
  w: Words
  task?: Task
  context: string
  close: () => void
  save: (task?: Task) => void
}) {
  const [name, setName] = useState(task ? taskName(task, w) : "")
  const [owner, setOwner] = useState(task?.owner ?? team[0])
  return (
    <Dialog
      open
      title={task ? w.editTask : w.link}
      description={<span className="fn-context">{context}</span>}
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <form
        className="fn-task-form"
        onSubmit={(event) => {
          event.preventDefault()
          if (task && name.trim() === taskName(task, w)) {
            if (owner === task.owner) close()
            else save({ ...task, owner })
          } else if (name.trim()) save({ name: name.trim(), owner, done: task?.done ?? false })
        }}
      >
        <label>
          {w.name}
          <Input maxLength={90} value={name} onValueChange={setName} />
        </label>
        <span>{w.owner}</span>
        <Select
          aria-label={w.owner}
          options={team.map((value) => ({ value, label: value }))}
          value={owner}
          onValueChange={setOwner}
        />
        <div>
          {task && (
            <Button size="sm" variant="danger" onClick={() => save()}>
              {w.remove}
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={close}>
            {w.cancel}
          </Button>
          <Button size="sm" type="submit" disabled={!name.trim()}>
            {w.apply}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

export type Proposal = { id: string; before: string; runs?: readonly RichTextRun[] }
type Props = {
  block: Block
  index: number
  total: number
  w: Words
  selected: boolean
  preview?: Proposal
  change: (patch: Partial<Block>, typing?: boolean) => void
  focus: () => void
  stop: () => void
  action: (kind: string) => void
}

function Review({ w, block, preview, action }: Props & { preview: Proposal }) {
  const { id, before } = preview
  const stale = block.runs !== preview.runs || plain(block, w) !== before
  const after = rewrite(before)
  return (
    <div className="fn-review">
      {after && !stale ? (
        <SuggestedEditReview
          label={w.ai}
          edits={[{ id, before, after, title: w.suggest, description: w.hint }]}
          onDecisionChange={(_, decision) => action(decision)}
        />
      ) : (
        <div role="alert">
          {stale ? w.stale : w.invalid}
          <Button variant="secondary" size="sm" onClick={() => action("ai")}>
            {w.retry}
          </Button>
          <Button
            iconOnly
            variant="ghost"
            size="sm"
            aria-label={w.dismiss}
            onClick={() => action("rejected")}
          >
            <X />
          </Button>
        </div>
      )}
    </div>
  )
}
function Handle({ index, total, block, w, action }: Props) {
  const label = w.actions + " " + (index + 1)
  const heading = block.kind === "heading"
  return (
    <DropdownMenu
      trigger={
        <Button title={label} aria-label={label} iconOnly size="sm" variant="ghost">
          <GripVertical />
        </Button>
      }
      items={[
        { id: "insert", label: w.insert, icon: <Plus /> },
        { id: "ai", label: w.ai, icon: <Sparkles /> },
        { id: "task", label: block.task ? w.editTask : w.link, icon: <SquareCheck /> },
        { id: "kind", label: heading ? w.paragraph : w.heading, icon: heading ? <Text /> : <Heading2 /> },
        { id: "up", label: w.up, icon: <ArrowUp />, disabled: index === 0, shortcut: "Alt ↑" },
        {
          id: "down",
          label: w.down,
          icon: <ArrowDown />,
          disabled: index === total - 1,
          shortcut: "Alt ↓",
        },
      ]}
      onSelect={action}
    />
  )
}
export function BlockEditor(props: Props) {
  const { block, w, index, selected, preview, focus, stop, action, change } = props
  const { task, kind, comments, resolved } = block
  const note = w.comment + " " + (index + 1)
  return (
    <section
      className="fn-block"
      data-block={block.id}
      data-kind={kind}
      data-active={selected || undefined}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return
        if (event.altKey && ["ArrowUp", "ArrowDown"].includes(event.key)) {
          event.preventDefault()
          action(event.key === "ArrowUp" ? "up" : "down")
        }
        if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
          event.preventDefault()
          action("insert")
        }
      }}
    >
      <Handle {...props} />
      <div
        className="fn-editor"
        style={{ "--fn-write": JSON.stringify(w.write) } as React.CSSProperties}
        onFocus={focus}
        onBlur={stop}
      >
        {kind === "callout" && <Lightbulb size={18} aria-hidden />}
        <RichTextEditor
          label={w.block + " " + (index + 1)}
          value={runs(block, w)}
          onValueChange={(runs) => change({ runs }, true)}
        />
      </div>
      <Button
        className="fn-comment"
        size="sm"
        variant="ghost"
        data-thread={comments.length > 0 || undefined}
        data-open={(comments.length && !resolved) || undefined}
        aria-label={
          comments.length
            ? note +
              " · " +
              comments.length +
              " " +
              (comments.length === 1 ? w.commentUnit : w.commentUnits)
            : note
        }
        title={note}
        onClick={() => action("comment")}
      >
        <MessageSquare />
        {comments.length || null}
      </Button>
      {task && (
        <div className="fn-linked" data-done={task.done}>
          <Checkbox
            checked={task.done}
            onCheckedChange={(done) => change({ task: { ...task, done } })}
            label={<span>{taskName(task, w)}</span>}
          />
          <Button size="sm" variant="ghost" onClick={() => action("task")}>
            <span className="fn-task-action">
              {w.editTask} {index + 1} ·{" "}
            </span>
            <b aria-hidden="true">{task.owner[0]}</b>
            {task.owner}
          </Button>
        </div>
      )}
      <AdaptiveHeight className="fn-suggestion">
        {preview && <Review {...props} preview={preview} />}
      </AdaptiveHeight>
    </section>
  )
}
