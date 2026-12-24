import { Button, Dialog, Textarea } from "@limo-ui/react"
import { PencilLine } from "lucide-react"
import { useState } from "react"
import { people, type Dispatch } from "./model"
import type { Words } from "./words"

export function Edit({
  w,
  index,
  text,
  owner,
  time,
  send,
}: {
  w: Words
  index: number
  text: string
  owner?: number
  time: string
  send: Dispatch
}) {
  const [open, show] = useState(false)
  const [draft, write] = useState<string>()
  const value = draft ?? text
  const [person, assign] = useState(owner)
  const [invalid, flag] = useState(false)
  const task = owner !== undefined
  const label = task ? w.edit : w.correct
  function change(next: boolean) {
    if (next) {
      write(undefined)
      assign(owner)
      flag(false)
    }
    show(next)
  }
  return (
    <Dialog
      className="gn-dialog"
      open={open}
      onOpenChange={change}
      title={label + " · " + time}
      trigger={
        <Button
          className="gn-edit"
          variant="ghost"
          size="sm"
          iconOnly={!task}
          aria-label={label + " " + time}
          title={label}
        >
          {task ? (
            <>
              <span className="gn-person" data-person={owner}>
                {people[owner][0]}
              </span>
              {people[owner].split(" ")[0]}
            </>
          ) : (
            <PencilLine size={15} />
          )}
        </Button>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!value.trim()) {
            flag(true)
            return
          }
          if (person !== undefined || value !== text)
            send(
              person === undefined
                ? { type: "correct", index, text: value }
                : { type: "task", index, text: value, owner: person, assignmentOnly: value === text },
            )
          show(false)
        }}
      >
        <label>
          {task ? w.task : w.sentence}
          <Textarea
            rows={4}
            maxLength={500}
            aria-invalid={invalid}
            value={value}
            onValueChange={(value) => {
              write(value)
              flag(false)
            }}
          />
        </label>
        {task && (
          <label>
            {w.owner}
            <select value={person} onChange={(e) => assign(Number(e.target.value))}>
              {people.map((name, i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        {invalid && <p role="alert">{w.invalid}</p>}
        <div>
          <Button variant="secondary" onClick={() => show(false)}>
            {w.cancel}
          </Button>
          <Button type="submit">{w.save}</Button>
        </div>
      </form>
    </Dialog>
  )
}
