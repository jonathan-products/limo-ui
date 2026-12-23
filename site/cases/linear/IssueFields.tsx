import { AssigneePicker, Button, Dialog, Field, Input, Select, Textarea } from "@limo-ui/react"
import { CircleDashed, Signal, UserRound } from "lucide-react"
import { useRef, useState, type RefObject } from "react"
import {
  me,
  people,
  priorities,
  projects,
  statuses,
  type Draft,
  type Properties,
  type View,
} from "./issues"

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
  const fields = { status, priority, assignee }
  return (
    <div className="relay-fields">
      <span>
        <CircleDashed size={15} />
        Status
      </span>
      <Choice
        label="Status"
        value={status}
        options={statuses}
        onChange={(status) => onChange({ ...fields, status })}
      />
      <span>
        <Signal size={15} />
        Priority
      </span>
      <Choice
        label="Priority"
        value={priority}
        options={priorities}
        onChange={(priority) => onChange({ ...fields, priority })}
      />
      <span>
        <UserRound size={15} />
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
  view: View
  open: boolean
  close: () => void
  create: (draft: Draft) => void
  returnTo: RefObject<HTMLElement | null>
}
export function CreateIssue({ view, open, close, create, returnTo }: CreateProps) {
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
      <IssueForm view={view} create={create} close={close} titleRef={titleRef} />
    </Dialog>
  )
}

function IssueForm({
  view,
  create,
  close,
  titleRef,
}: Pick<CreateProps, "view" | "create" | "close"> & { titleRef: RefObject<HTMLInputElement | null> }) {
  const [draft, setDraft] = useState<Draft>({
    title: "",
    description: "",
    status: "Todo",
    priority: "Medium",
    assignee: view === "My issues" ? me.id : null,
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
