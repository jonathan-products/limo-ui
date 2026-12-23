import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { ScrollArea, Stack, Text } from "@limo-ui/react"

const en = {
  "Recent activity": "Recent activity",
  "Cam opened a review": "Cam opened a review",
  "Zuri added a file": "Zuri added a file",
  "Mira published the notes": "Mira published the notes",
  "Cam invited the team": "Cam invited the team",
  "Zuri closed the issue": "Zuri closed the issue",
}
const copy = {
  en,
  "zh-CN": {
    "Recent activity": "近期活动",
    "Cam opened a review": "Cam 发起了评审",
    "Zuri added a file": "Zuri 添加了文件",
    "Mira published the notes": "Mira 发布了笔记",
    "Cam invited the team": "Cam 邀请了团队",
    "Zuri closed the issue": "Zuri 关闭了问题",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <ScrollArea aria-label={t("Recent activity")} maxHeight="7rem">
      <Stack>
        {(
          [
            "Cam opened a review",
            "Zuri added a file",
            "Mira published the notes",
            "Cam invited the team",
            "Zuri closed the issue",
          ] as const
        ).map((entry) => (
          <Text key={entry}>{t(entry)}</Text>
        ))}
      </Stack>
    </ScrollArea>
  )
}
