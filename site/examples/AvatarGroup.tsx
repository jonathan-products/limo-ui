import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { AvatarGroup } from "@limo-ui/react"

const en = { label: "Project contributors" }
const messages = { en, "zh-CN": { label: "项目贡献者" } } satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <AvatarGroup
      label={copy.label}
      max={3}
      avatars={[
        { name: "Inez Park", fallback: "IP" },
        { name: "Remi Flores", fallback: "RF" },
        { name: "Mika Chen", fallback: "MC" },
        { name: "Eli Wilson", fallback: "EW" },
      ]}
    />
  )
}
