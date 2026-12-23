"use client"

import { clsx } from "clsx"
import { File, Folder, FolderOpen } from "lucide-react"
import { useMemo } from "react"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { TreeView, type TreeViewItem, type TreeViewProps } from "./TreeView.js"

interface FileTreeIdentity {
  /** Unique across the supplied tree, independent of the file name or location. */
  id: string
  name: string
}

export interface FileTreeFile extends FileTreeIdentity {
  kind: "file"
}

export interface FileTreeDirectory extends FileTreeIdentity {
  kind: "directory"
  children?: readonly FileTreeEntry[]
}

export type FileTreeEntry = FileTreeFile | FileTreeDirectory

export interface FileTreeSelection {
  entry: FileTreeEntry
  /** Directories from the root to the selected entry’s parent. */
  ancestors: readonly FileTreeDirectory[]
  /** Display name segments from the root to the selected entry. */
  path: readonly string[]
}

export interface FileTreeProps extends Pick<
  TreeViewProps,
  | "className"
  | "selectedId"
  | "defaultSelectedId"
  | "expandedIds"
  | "defaultExpandedIds"
  | "onExpandedChange"
  | "onItemActivate"
> {
  entries: readonly FileTreeEntry[]
  label?: string
  /** Override the accessible descriptions for files or folders. */
  typeLabels?: Partial<Record<FileTreeEntry["kind"], string>>
  onSelectedChange?: (id: string, selection: FileTreeSelection) => void
}

interface IndexedEntry {
  entry: FileTreeEntry
  parent?: FileTreeDirectory
}

type FileTreeMessages = { label: string; types: Record<FileTreeEntry["kind"], string> }
const fileTreeMessages = {
  en: { label: "Files", types: { file: "File", directory: "Folder" } },
  "zh-CN": { label: "文件", types: { file: "文件", directory: "文件夹" } },
} satisfies Record<LimoLocale, FileTreeMessages>

function fileIcon(kind: FileTreeEntry["kind"]) {
  if (kind === "file") return <File size={16} data-file-kind="file" />
  return (
    <span className="limo-file-tree-folder" data-file-kind="directory">
      <Folder size={16} />
      <FolderOpen size={16} />
    </span>
  )
}

function fileModel(
  entries: readonly FileTreeEntry[],
  typeLabels: FileTreeProps["typeLabels"],
  defaultTypeLabels: FileTreeMessages["types"],
) {
  const byId = new Map<string, IndexedEntry>()
  function convert(entries: readonly FileTreeEntry[], parent?: FileTreeDirectory): TreeViewItem[] {
    const items: TreeViewItem[] = []
    for (const entry of entries) {
      if (!entry.id || !entry.name || byId.has(entry.id)) continue
      byId.set(entry.id, { entry, parent })
      items.push({
        id: entry.id,
        label: entry.name,
        description: typeLabels?.[entry.kind] ?? defaultTypeLabels[entry.kind],
        icon: fileIcon(entry.kind),
        children: entry.kind === "directory" && entry.children ? convert(entry.children, entry) : undefined,
      })
    }
    return items
  }
  return { items: convert(entries), byId }
}

function fileSelection(indexed: IndexedEntry, byId: ReadonlyMap<string, IndexedEntry>): FileTreeSelection {
  const ancestors: FileTreeDirectory[] = []
  let parent = indexed.parent
  while (parent) {
    ancestors.push(parent)
    parent = byId.get(parent.id)?.parent
  }
  ancestors.reverse()
  const path = [...ancestors.map(({ name }) => name), indexed.entry.name]
  return { entry: indexed.entry, ancestors, path }
}

export function FileTree({
  entries,
  label,
  typeLabels,
  onSelectedChange,
  className,
  ...props
}: FileTreeProps) {
  const { locale } = useLimoLocale()
  const messages = fileTreeMessages[locale]
  const { items, byId } = useMemo(
    () => fileModel(entries, typeLabels, messages.types),
    [entries, typeLabels, messages],
  )
  return (
    <TreeView
      {...props}
      label={label ?? messages.label}
      items={items}
      className={clsx("limo-file-tree", className)}
      onSelectedChange={(id) => {
        const indexed = byId.get(id)
        if (indexed) onSelectedChange?.(id, fileSelection(indexed, byId))
      }}
    />
  )
}
