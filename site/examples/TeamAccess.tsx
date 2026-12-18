import { useState } from "react"
import { Button, Dialog, Field, Input, TeamAccess, type TeamMember } from "@limo-ui/react"

const initial: TeamMember[] = [
  {
    id: "1",
    name: "Sofia Chen",
    email: "sofia@studio.test",
    role: "Owner",
    readOnly: true,
    image: "./photos/1494790108377-be9c29b29330.jpg",
  },
  {
    id: "2",
    name: "James Wilson",
    email: "james@studio.test",
    role: "Editor",
    image: "./photos/1500648767791-00dcc994a43e.jpg",
  },
  {
    id: "3",
    name: "Olivia Davis",
    email: "olivia@studio.test",
    role: "Viewer",
    image: "./photos/1534528741775-53994a69daeb.jpg",
  },
]
export default function Example() {
  const [people, setPeople] = useState(initial)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState("")
  return (
    <>
      <TeamAccess
        members={people}
        roles={["Editor", "Viewer", "Admin"]}
        onRoleChange={(id, role) =>
          setPeople((prev) => prev.map((m) => (m.id === id ? { ...m, role } : m)))
        }
        onInvite={() => {
          setError("")
          setOpen(true)
        }}
      />
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Invite a teammate"
        description="This preview adds a local member. No email will be sent."
      >
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const email = String(new FormData(event.currentTarget).get("email")).trim().toLowerCase()
            if (people.some((m) => m.email === email)) return setError("Already a member.")
            setPeople((prev) => [...prev, { id: email, name: email.split("@")[0], email, role: "Viewer" }])
            setOpen(false)
          }}
        >
          <Field label="Email" error={error}>
            <Input name="email" type="email" required maxLength={120} placeholder="name@studio.test" />
          </Field>
          <Button type="submit" style={{ marginTop: 16 }}>
            Add member
          </Button>
        </form>
      </Dialog>
    </>
  )
}
