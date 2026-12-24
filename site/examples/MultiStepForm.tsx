import { useState } from "react"
import { useLimoLocale, type LimoLocale, Button, Card, Field, Input, MultiStepForm } from "@limo-ui/react"

const en = {
  ready: "{name} is ready.",
  start: "Start over",
  profile: "Profile",
  name: "Your name",
  workspace: "Workspace",
  workspaceName: "Workspace name",
  invalid: "Enter a workspace name.",
  review: "Review",
  createPrefix: "Create the workspace",
  createSuffix: "?",
  submit: "Create workspace",
  back: "Back",
  next: "Continue",
}
const copy = {
  en,
  "zh-CN": {
    ready: "{name} 已就绪。",
    start: "重新开始",
    profile: "个人资料",
    name: "你的姓名",
    workspace: "工作区",
    workspaceName: "工作区名称",
    invalid: "请输入工作区名称。",
    review: "审查",
    createPrefix: "创建工作区",
    createSuffix: "？",
    submit: "创建工作区",
    back: "返回",
    next: "继续",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [name, setName] = useState("Studio North")
  const [created, setCreated] = useState("")
  if (created)
    return (
      <Card>
        <p>{m.ready.replace("{name}", created)}</p>
        <Button onClick={() => setCreated("")}>{m.start}</Button>
      </Card>
    )
  return (
    <MultiStepForm
      defaultCurrent={1}
      steps={[
        {
          label: m.profile,
          content: (
            <Field label={m.name}>
              <Input name="user" defaultValue="Alex" required />
            </Field>
          ),
        },
        {
          label: m.workspace,
          content: (
            <Field label={m.workspaceName}>
              <Input name="workspace" required maxLength={40} value={name} onValueChange={setName} />
            </Field>
          ),
          validate: () => (name.trim() ? "" : m.invalid),
        },
        {
          label: m.review,
          content: (
            <span>
              {m.createPrefix} <strong>{name}</strong>
              {m.createSuffix}
            </span>
          ),
        },
      ]}
      onComplete={(data) => setCreated(String(data.get("workspace")))}
      submitLabel={m.submit}
      backLabel={m.back}
      nextLabel={m.next}
    />
  )
}
