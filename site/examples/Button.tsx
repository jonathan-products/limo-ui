import { useEffect, useState } from "react"
import { Bookmark, Check, Plus, RotateCcw } from "lucide-react"
import { Button } from "@limo-ui/react"
import { Card, Stack, Text, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  title: "Reading list",
  add: "Add item",
  save: "Save list",
  reset: "Reset",
  saving: "Saving…",
  empty: "No items yet",
  one: "1 item",
  many: "{count} items",
  savedOne: "Saved 1 item",
  savedMany: "Saved {count} items",
}
const copy = {
  en,
  "zh-CN": {
    title: "阅读清单",
    add: "添加项目",
    save: "保存列表",
    reset: "重置",
    saving: "保存中…",
    empty: "暂无项目",
    one: "1 项",
    many: "{count} 项",
    savedOne: "已保存 1 项",
    savedMany: "已保存 {count} 项",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = copy[locale]
  const [count, setCount] = useState(0)
  const [state, setState] = useState<"editing" | "saving" | "saved">("editing")
  const saving = state === "saving"
  const saved = state === "saved"
  const quantity = count === 1 ? t.one : t.many
  const result = count === 1 ? t.savedOne : t.savedMany
  const status = saving ? t.saving : saved ? result : count ? quantity : t.empty

  useEffect(() => {
    if (!saving) return
    const timer = window.setTimeout(() => setState("saved"), 1000)
    return () => window.clearTimeout(timer)
  }, [saving])

  function edit(value: number) {
    setCount(value)
    setState("editing")
  }

  return (
    <Card>
      <Stack gap={4}>
        <Stack direction="row" justify="space-between" align="center" gap={2}>
          <Stack gap={1}>
            <Stack direction="row" gap={2} align="center">
              <Bookmark size={16} aria-hidden />
              <Text as="span" weight="semibold">
                {t.title}
              </Text>
            </Stack>
            <Text size="sm" tone="muted" role="status">
              {status.replace("{count}", count.toLocaleString(locale))}
            </Text>
          </Stack>
          <Button
            variant="ghost"
            iconOnly
            aria-label={t.reset}
            disabled={!count || saving}
            onClick={() => edit(0)}
          >
            <RotateCcw size={16} aria-hidden />
          </Button>
        </Stack>
        <Stack direction="row" gap={2} wrap>
          <Button
            variant="secondary"
            disabled={saving}
            onClick={() => edit(count + 1)}
            style={{ flexGrow: 1 }}
          >
            <Plus size={16} aria-hidden />
            {t.add}
          </Button>
          <Button
            loading={saving}
            focusableWhileLoading
            disabled={!count}
            onClick={() => setState("saving")}
            style={{ flexGrow: 1 }}
          >
            <Check size={16} aria-hidden />
            {t.save}
          </Button>
        </Stack>
      </Stack>
    </Card>
  )
}
