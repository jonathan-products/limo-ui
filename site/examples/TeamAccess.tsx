import { useState } from "react"
import {
  useLimoLocale,
  type LimoLocale,
  Button,
  Dialog,
  Field,
  Input,
  TeamAccess,
  type TeamMember,
} from "@limo-ui/react"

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
const en = {
  Owner: "Owner",
  Editor: "Editor",
  Viewer: "Viewer",
  Admin: "Admin",
  "Team members": "Team members",
  "Invite a teammate": "Invite a teammate",
  "This preview adds a local member. No email will be sent.":
    "This preview adds a local member. No email will be sent.",
  "Already a member.": "Already a member.",
  Email: "Email",
  "Add member": "Add member",
}
const copy = {
  en,
  "zh-CN": {
    Owner: "所有者",
    Editor: "编辑者",
    Viewer: "查看者",
    Admin: "管理员",
    "Team members": "团队成员",
    "Invite a teammate": "邀请团队成员",
    "This preview adds a local member. No email will be sent.":
      "此预览仅在本地添加成员，不会发送电子邮件。",
    "Already a member.": "已经是团队成员。",
    Email: "电子邮箱",
    "Add member": "添加成员",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [people, setPeople] = useState(initial)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState(false)
  const roles = ["Editor", "Viewer", "Admin"] as const
  return (
    <>
      <TeamAccess
        title={t("Team members")}
        members={people.map((person) => ({ ...person, role: t(person.role as keyof typeof en) }))}
        roles={roles.map(t)}
        onRoleChange={(id, role) =>
          setPeople((prev) =>
            prev.map((m) =>
              m.id === id ? { ...m, role: roles.find((value) => t(value) === role) ?? role } : m,
            ),
          )
        }
        onInvite={() => {
          setError(false)
          setOpen(true)
        }}
      />
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={t("Invite a teammate")}
        description={t("This preview adds a local member. No email will be sent.")}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const email = String(new FormData(event.currentTarget).get("email")).trim().toLowerCase()
            if (people.some((m) => m.email === email)) return setError(true)
            setPeople((prev) => [...prev, { id: email, name: email.split("@")[0], email, role: "Viewer" }])
            setOpen(false)
          }}
        >
          <Field label={t("Email")} error={error ? t("Already a member.") : ""}>
            <Input name="email" type="email" required maxLength={120} placeholder="name@studio.test" />
          </Field>
          <Button type="submit" style={{ marginTop: 16 }}>
            {t("Add member")}
          </Button>
        </form>
      </Dialog>
    </>
  )
}
