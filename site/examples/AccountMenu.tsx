import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { AccountMenu, Stack, Text } from "@limo-ui/react"

const items = [
  { id: "profile", label: "Profile" },
  { id: "settings", label: "Settings" },
]

const en = { label: "Account menu", profile: "Profile", settings: "Settings", chosen: "selected" }
const messages = {
  en,
  "zh-CN": { label: "账户菜单", profile: "个人资料", settings: "设置", chosen: "已选择" },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const localized = items.map((item) => ({
    ...item,
    label: item.id === "profile" ? copy.profile : copy.settings,
  }))
  const [selection, setSelection] = useState<string>()
  return (
    <Stack align="start">
      <AccountMenu
        name="Avery Chen"
        fallback="AC"
        items={localized}
        label={copy.label}
        onSelect={setSelection}
      />
      {selection && (
        <Text role="status" size="sm">
          {localized.find(({ id }) => id === selection)?.label} {copy.chosen}
        </Text>
      )}
    </Stack>
  )
}
