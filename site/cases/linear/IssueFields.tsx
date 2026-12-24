import { issueText, useLinearLocale } from "./locale"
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
  const { text } = useLinearLocale()
  const Mark = marks[status]
  return (
    <span role="img" aria-label={text(status)} title={text(status)} data-status={status}>
      <Mark aria-hidden size={15} />
    </span>
  )
}

export function PriorityMark({ priority }: { priority: Issue["priority"] }) {
  const { locale, text } = useLinearLocale()
  return (
    <span
      className="relay-priority"
      role="img"
      aria-label={locale === "zh-CN" ? text(priority) + "优先级" : priority + " priority"}
      title={locale === "zh-CN" ? text(priority) + "优先级" : priority + " priority"}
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
  const { text } = useLinearLocale()
  return (
    <Select
      size="sm"
      aria-label={text(label)}
      value={value}
      options={options.map((value) => ({ value, label: text(value) }))}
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
  const { t } = useLinearLocale()
  const { status, priority, assignee } = value
  const person = owner(assignee)
  const fields = { status, priority, assignee }
  return (
    <div className="relay-fields">
      <span>
        <StatusMark status={status} />
        {t("Status")}
      </span>
      <Choice
        label="Status"
        value={status}
        options={statuses}
        onChange={(status) => onChange({ ...fields, status })}
      />
      <span>
        <PriorityMark priority={priority} />
        {t("Priority")}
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
        {t("Assignee")}
      </span>
      <AssigneePicker
        label={t("Assignee")}
        unassignedLabel={t("Unassigned")}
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
  const { t } = useLinearLocale()
  const titleRef = useRef<HTMLInputElement>(null)
  return (
    <Dialog
      className="relay-dialog"
      closeLabel={t("Close")}
      open={open}
      onOpenChange={(next) => {
        if (!next) close()
      }}
      title={t("New issue")}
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
  const { t } = useLinearLocale()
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
      <Field label={t("Issue title")}>
        <Input
          ref={titleRef}
          required
          maxLength={150}
          placeholder={t("What needs to happen?")}
          value={draft.title}
          onValueChange={(title) => setDraft({ ...draft, title })}
        />
      </Field>
      <Field label={t("Description")}>
        <Textarea
          rows={3}
          maxLength={3000}
          placeholder={t("Add context…")}
          value={draft.description}
          onValueChange={(description) => setDraft({ ...draft, description })}
        />
      </Field>
      <div className="relay-fields">
        <span>{t("Project")}</span>
        <Choice
          label={t("Project")}
          options={projects}
          value={draft.project}
          onChange={(project) => setDraft({ ...draft, project })}
        />
      </div>
      <IssueFields value={draft} onChange={(fields) => setDraft({ ...draft, ...fields })} />
      <footer>
        <Button variant="ghost" onClick={close}>
          {t("Cancel")}
        </Button>
        <Button variant="accent" type="submit" disabled={!title}>
          {t("Create issue")}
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
  issue: Pick<Issue, "title" | "description" | "seededTitle" | "seededDescription">
  close: () => void
  save: (next: Pick<Draft, "title" | "description">) => void
}) {
  const { t, locale } = useLinearLocale()
  const [original] = useState(() => ({
    title: issueText(locale, issue, "title"),
    description: issueText(locale, issue, "description"),
  }))
  const [title, setTitle] = useState(original.title)
  const [description, setDescription] = useState(original.description)
  const input = useRef<HTMLInputElement>(null)
  return (
    <Dialog
      className="relay-dialog"
      closeLabel={t("Close")}
      title={t("Edit issue")}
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
          if (title.trim())
            save({
              title: title.trim() === original.title ? issue.title : title.trim(),
              description:
                description.trim() === original.description ? issue.description : description.trim(),
            })
        }}
      >
        <Field label={t("Issue title")}>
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
            {t("Enter an issue title")}
          </div>
        )}
        <Field label={t("Description")}>
          <Textarea rows={5} value={description} maxLength={3000} onValueChange={setDescription} />
        </Field>
        <footer>
          <Button variant="ghost" onClick={close}>
            {t("Cancel")}
          </Button>
          <Button type="submit" variant="accent" disabled={!title.trim()}>
            {t("Save changes")}
          </Button>
        </footer>
      </form>
    </Dialog>
  )
}
