import { useState } from "react"
import { useLimoLocale, type LimoLocale, Text, Stack, WorkspaceSwitcher } from "@limo-ui/react"

const workspaces = [
  { id: "studio", name: "Studio" },
  { id: "personal", name: "Personal" },
]

const en = {
  Studio: "Studio",
  Personal: "Personal",
  "Current:": "Current:",
  "Choose workspace": "Choose workspace",
  "Switch workspace": "Switch workspace",
}
const copy = {
  en,
  "zh-CN": {
    Studio: "工作室",
    Personal: "个人",
    "Current:": "当前：",
    "Choose workspace": "选择工作区",
    "Switch workspace": "切换工作区",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [workspace, setWorkspace] = useState("studio")
  return (
    <Stack align="start">
      <WorkspaceSwitcher
        workspaces={workspaces.map((workspace) => ({
          ...workspace,
          name: t(workspace.name as keyof typeof en),
        }))}
        placeholder={t("Choose workspace")}
        label={t("Switch workspace")}
        value={workspace}
        onValueChange={setWorkspace}
      />
      <Text role="status" size="sm">
        {t("Current:")} {t(workspaces.find(({ id }) => id === workspace)!.name as keyof typeof en)}
      </Text>
    </Stack>
  )
}
