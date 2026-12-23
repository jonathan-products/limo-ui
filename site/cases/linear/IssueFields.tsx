import { Avatar, AssigneePicker, Button, Dialog, Field, Input, Select, Textarea } from "@limo-ui/react"
import { Circle, CircleCheck, CircleDot, CircleDashed, UserRound } from "lucide-react"
import { useRef, useState, type RefObject } from "react"
import {
  owner,
  type Issue,
  people,
  priorities,
  projects,
  statuses,
  type Draft,
  type Properties,
  type View,
} from "./issues"

const marks = {
  "In progress": Circle,
  "In review": CircleDot,
  Todo: Circle,
  Backlog: CircleDashed,
  Done: CircleCheck,
}
export function StatusMark({ status }: { status: Issue["status"] }) {
  const Mark = marks[status]
  return (
    <span role="img" aria-label={status} title={status} data-status={status}>
      <Mark aria-hidden size={15} />
    </span>
  )
}

export function PriorityMark({ priority }: { priority: Issue["priority"] }) {
  return (
    <span
      className="relay-priority"
      role="img"
      aria-label={priority + " priority"}
      title={priority + " priority"}
      data-priority={priority}
    >
      {priority === "Urgent" ? (
        "!"
      ) : (
        <>
          <i />
          <i />
          <i />
        </>
      )}
    </span>
  )
}
interface ChoiceProps<T extends string> {
  label: string
  options: readonly T[]
  value: T
  onChange: (choice: T) => void
}
export function Choice<T extends string>({ label, options, value, onChange }: ChoiceProps<T>) {
  return (
    <Select
      size="sm"
      aria-label={label}
      value={value}
      options={options.map((value) => ({ value, label: value }))}
      onValueChange={(next) => {
        const choice = options.find((option) => option === next)
        if (choice) onChange(choice)
      }}
    />
  )
}

export function IssueFields({
  value,
  onChange,
}: {
  value: Properties
  onChange: (next: Properties) => void
}) {
  const { status, priority, assignee } = value
  const person = owner(assignee)
  const fields = { status, priority, assignee }
  return (
    <div className="relay-fields">
      <span>
        <StatusMark status={status} />
        Status
      </span>
      <Choice
        label="Status"
        value={status}
        options={statuses}
        onChange={(status) => onChange({ ...fields, status })}
      />
      <span>
        <PriorityMark priority={priority} />
        Priority
      </span>
      <Choice
        label="Priority"
        value={priority}
        options={priorities}
        onChange={(priority) => onChange({ ...fields, priority })}
      />
      <span>
        {person ? (
          <Avatar size="sm" data-person={person.id} fallback={person.initials} />
        ) : (
          <UserRound size={15} />
        )}
        Assignee
      </span>
      <AssigneePicker
        people={people}
        value={assignee}
        onValueChange={(assignee) => onChange({ ...fields, assignee })}
      />
    </div>
  )
}

interface CreateProps {
  initial: Properties
  view: View
  open: boolean
  close: () => void
  create: (draft: Draft) => void
  returnTo: RefObject<HTMLElement | null>
}
export function CreateIssue({ initial, view, open, close, create, returnTo }: CreateProps) {
  const titleRef = useRef<HTMLInputElement>(null)
  return (
    <Dialog
      className="relay-dialog"
      open={open}
      onOpenChange={(next) => {
        if (!next) close()
      }}
      title="New issue"
      initialFocus={titleRef}
      finalFocus={returnTo}
    >
      <IssueForm initial={initial} view={view} create={create} close={close} titleRef={titleRef} />
    </Dialog>
  )
}

function IssueForm({
  initial,
  view,
  create,
  close,
  titleRef,
}: Pick<CreateProps, "initial" | "view" | "create" | "close"> & {
  titleRef: RefObject<HTMLInputElement | null>
}) {
  const [draft, setDraft] = useState<Draft>({
    title: "",
    description: "",
    ...initial,
    project: projects.find((item) => view === item) ?? projects[0],
  })
  const title = draft.title.trim()
  return (
    <form
      className="relay-form"
      onSubmit={(event) => {
        event.preventDefault()
        if (title) create({ ...draft, title, description: draft.description.trim() })
      }}
    >
      <Field label="Issue title">
        <Input
          ref={titleRef}
          required
          maxLength={150}
          placeholder="What needs to happen?"
          value={draft.title}
          onValueChange={(title) => setDraft({ ...draft, title })}
        />
      </Field>
      <Field label="Description">
        <Textarea
          rows={3}
          maxLength={3000}
          placeholder="Add context…"
          value={draft.description}
          onValueChange={(description) => setDraft({ ...draft, description })}
        />
      </Field>
      <div className="relay-fields">
        <span>Project</span>
        <Choice
          label="Project"
          options={projects}
          value={draft.project}
          onChange={(project) => setDraft({ ...draft, project })}
        />
      </div>
      <IssueFields value={draft} onChange={(fields) => setDraft({ ...draft, ...fields })} />
      <footer>
        <Button variant="ghost" onClick={close}>
          Cancel
        </Button>
        <Button variant="accent" type="submit" disabled={!title}>
          Create issue
        </Button>
      </footer>
    </form>
  )
}

export function EditIssue({
  issue,
  close,
  save,
}: {
  issue: Pick<Draft, "title" | "description">
  close: () => void
  save: (next: Pick<Draft, "title" | "description">) => void
}) {
  const [title, setTitle] = useState(issue.title)
  const [description, setDescription] = useState(issue.description)
  const input = useRef<HTMLInputElement>(null)
  return (
    <Dialog
      className="relay-dialog"
      title="Edit issue"
      open
      initialFocus={input}
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <form
        className="relay-form"
        onSubmit={(event) => {
          event.preventDefault()
          if (title.trim()) save({ title: title.trim(), description: description.trim() })
        }}
      >
        <Field label="Issue title">
          <Input
            ref={input}
            value={title}
            maxLength={150}
            aria-invalid={!title.trim()}
            onValueChange={setTitle}
          />
        </Field>
        {!title.trim() && (
          <div className="relay-error" role="alert">
            Enter an issue title
          </div>
        )}
        <Field label="Description">
          <Textarea rows={5} value={description} maxLength={3000} onValueChange={setDescription} />
        </Field>
        <footer>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" variant="accent" disabled={!title.trim()}>
            Save changes
          </Button>
        </footer>
      </form>
    </Dialog>
  )
}
