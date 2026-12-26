import { useState } from "react"
import {
  Archive,
  ArchiveRestore,
  FileText,
  Lock,
  LockOpen,
  Pin,
  PinOff,
  Share2,
  Star,
  StarOff,
} from "lucide-react"
import {
  AdaptiveHeight,
  Card,
  OverflowList,
  Stack,
  Text,
  useLimoLocale,
  type LimoLocale,
} from "@limo-ui/react"

const en = {
  title: "Field research brief",
  details: "PDF · 2.4 MB",
  actions: "File actions",
  star: "Star",
  unstar: "Unstar",
  pin: "Pin",
  unpin: "Unpin",
  lock: "Lock",
  unlock: "Unlock",
  share: "Share",
  archive: "Archive",
  restore: "Restore",
  starred: "Starred",
  pinned: "Pinned",
  locked: "Locked",
  archived: "Archived",
  restored: "Restored",
}
const messages = {
  en,
  "zh-CN": {
    title: "实地调研简报",
    details: "PDF · 2.4 MB",
    actions: "文件操作",
    star: "收藏",
    unstar: "取消收藏",
    pin: "置顶",
    unpin: "取消置顶",
    lock: "锁定",
    unlock: "解锁",
    share: "分享",
    archive: "归档",
    restore: "还原",
    starred: "已收藏",
    pinned: "已置顶",
    locked: "已锁定",
    archived: "已归档",
    restored: "已还原",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = messages[locale]
  const [active, setActive] = useState<readonly string[]>([])
  const [restored, setRestored] = useState(false)
  const star = active.includes("star")
  const pin = active.includes("pin")
  const lock = active.includes("lock")
  const archive = active.includes("archive")
  const status = [
    star && m.starred,
    pin && m.pinned,
    lock && m.locked,
    archive && m.archived,
    restored && m.restored,
  ]
  return (
    <Card style={{ inlineSize: "100%", maxInlineSize: "42rem", marginInline: "auto" }}>
      <Stack gap={4}>
        <AdaptiveHeight>
          <Stack direction="row" align="center">
            <span
              style={{
                display: "grid",
                flex: "none",
                placeItems: "center",
                width: "var(--limo-control-lg)",
                height: "var(--limo-control-lg)",
                borderRadius: "var(--limo-radius-md)",
                background: "color-mix(in srgb, var(--limo-accent) 10%, transparent)",
                color: "var(--limo-accent)",
              }}
            >
              <FileText size={22} aria-hidden="true" />
            </span>
            <div style={{ minInlineSize: 0 }}>
              <Text as="div" weight="semibold">
                {m.title}
              </Text>
              <Text as="div" size="sm" tone="muted" role="status">
                {status.filter(Boolean).join(" · ") || m.details}
              </Text>
            </div>
          </Stack>
        </AdaptiveHeight>
        <OverflowList
          aria-label={m.actions}
          items={[
            { id: "star", label: star ? m.unstar : m.star, icon: star ? <StarOff /> : <Star /> },
            { id: "pin", label: pin ? m.unpin : m.pin, icon: pin ? <PinOff /> : <Pin /> },
            { id: "lock", label: lock ? m.unlock : m.lock, icon: lock ? <LockOpen /> : <Lock /> },
            { id: "share", label: m.share, icon: <Share2 />, disabled: true },
            {
              id: "archive",
              label: archive ? m.restore : m.archive,
              icon: archive ? <ArchiveRestore /> : <Archive />,
            },
          ]}
          onSelect={(id) => {
            setRestored(id === "archive" && archive)
            setActive((current) =>
              current.includes(id) ? current.filter((key) => key !== id) : [...current, id],
            )
          }}
        />
      </Stack>
    </Card>
  )
}
