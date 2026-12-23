import { useState } from "react"
import {
  useLimoLocale,
  type LimoLocale,
  FileTree,
  type FileTreeEntry,
  type FileTreeSelection,
} from "@limo-ui/react"

const entries = [
  {
    id: "brand",
    name: "Brand",
    kind: "directory",
    children: [
      { id: "guidelines", name: "Guidelines.md", kind: "file" },
      {
        id: "assets",
        name: "Assets",
        kind: "directory",
        children: [
          {
            id: "logo",
            name: "ResponsiveWordmarkWideWithClearSpaceAndBaselineGuide.svg",
            kind: "file",
          },
        ],
      },
    ],
  },
  { id: "archive", name: "Archive", kind: "directory" },
  { id: "notes", name: "Handoff notes.txt", kind: "file" },
] as const satisfies readonly FileTreeEntry[]

const en = {
  title: "Design files",
  activations: "Item activations:",
  selected: "Selected path",
}
const copy = {
  en,
  "zh-CN": {
    title: "设计文件",
    activations: "已激活次数：",
    selected: "所选路径",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const [activations, setActivations] = useState(0)
  const [selection, setSelection] = useState<FileTreeSelection>()

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-2)" }}>
      <FileTree
        label={messages.title}
        entries={entries}
        defaultExpandedIds={["brand"]}
        onItemActivate={() => setActivations((count) => count + 1)}
        onSelectedChange={(_, next) => setSelection(next)}
      />
      <small>
        {messages.activations} {activations}
      </small>
      {selection && (
        <output aria-label={messages.selected} style={{ overflowWrap: "anywhere" }}>
          {selection.path.join(" / ")}
        </output>
      )}
    </div>
  )
}
