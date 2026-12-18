import { useState } from "react"
import { FileTree, type FileTreeEntry, type FileTreeSelection } from "@limo-ui/react"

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

export default function Example() {
  const [selection, setSelection] = useState<FileTreeSelection>()

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-2)" }}>
      <FileTree
        label="Design files"
        entries={entries}
        defaultExpandedIds={["brand"]}
        onSelectedChange={(_, next) => setSelection(next)}
      />
      {selection && (
        <output aria-label="Selected path" style={{ overflowWrap: "anywhere" }}>
          {selection.path.join(" / ")}
        </output>
      )}
    </div>
  )
}
