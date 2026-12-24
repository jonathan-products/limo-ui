import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { FileTree, type FileTreeEntry } from "@limo-ui/react"

const entries = [
  {
    id: "project",
    name: "Project",
    kind: "directory",
    children: [
      {
        id: "references",
        name: "References",
        kind: "directory",
        children: [{ id: "guide", name: "Guide.md", kind: "file" }],
      },
      { id: "empty", name: "Empty folder", kind: "directory" },
    ],
  },
  {
    id: "archive",
    name: "Archive",
    kind: "directory",
    children: [{ id: "backup", name: "Guide.md", kind: "file" }],
  },
] as const satisfies readonly FileTreeEntry[]

function item(name: string) {
  return screen.getByText(name, { exact: true }).closest<HTMLElement>('[role="treeitem"]')!
}

describe("FileTree", () => {
  it("reopens a selected file by keyboard without reporting another selection", async () => {
    const user = userEvent.setup()
    const activate = vi.fn()
    const select = vi.fn()
    render(
      <FileTree
        entries={entries}
        defaultExpandedIds={["project", "references"]}
        onItemActivate={activate}
        onSelectedChange={select}
      />,
    )
    await user.click(screen.getByText("Guide.md"))
    await user.keyboard("{Enter}")
    expect(activate.mock.calls).toEqual([["guide"], ["guide"]])
    expect(select).toHaveBeenCalledTimes(1)
    expect(screen.getByRole("tree")).toHaveFocus()
  })

  it("reuses the tree keyboard behavior and reports the selected file with its full ancestry", async () => {
    const user = userEvent.setup()
    const select = vi.fn()
    const expand = vi.fn()
    render(
      <FileTree
        label="Workspace files"
        entries={entries}
        onSelectedChange={select}
        onExpandedChange={expand}
      />,
    )
    await user.tab()
    expect(screen.getByRole("tree", { name: "Workspace files" })).toHaveFocus()
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{Enter}")

    expect(expand.mock.calls).toEqual([[["project"]], [["project", "references"]]])
    expect(item("Guide.md")).toHaveAttribute("aria-selected", "true")
    expect(select).toHaveBeenCalledExactlyOnceWith("guide", {
      entry: entries[0].children[0].children[0],
      ancestors: [entries[0], entries[0].children[0]],
      path: ["Project", "References", "Guide.md"],
    })
  })

  it("distinguishes identical filenames by ID and preserves controlled selection and expansion", async () => {
    const user = userEvent.setup()
    const select = vi.fn()
    const expand = vi.fn()
    render(
      <FileTree
        entries={entries}
        selectedId="guide"
        expandedIds={["project", "references", "archive"]}
        onSelectedChange={select}
        onExpandedChange={expand}
      />,
    )
    const candidates = screen.getAllByRole("treeitem", { name: "Guide.md" })
    await user.click(within(candidates[1]).getByText("Guide.md"))
    expect(select).toHaveBeenCalledExactlyOnceWith("backup", {
      entry: entries[1].children[0],
      ancestors: [entries[1]],
      path: ["Archive", "Guide.md"],
    })
    expect(candidates[0]).toHaveAttribute("aria-selected", "true")
    expect(candidates[1]).toHaveAttribute("aria-selected", "false")
    await user.click(item("Archive").querySelector(".limo-tree-disclosure")!)
    expect(expand).toHaveBeenCalledExactlyOnceWith(["project", "references"])
    expect(candidates[1]).toBeVisible()
  })

  it("shows an empty directory as a selectable folder without synthetic children", async () => {
    const user = userEvent.setup()
    const select = vi.fn()
    render(
      <FileTree
        entries={entries}
        defaultExpandedIds={["project", "references"]}
        onSelectedChange={select}
      />,
    )
    const folder = item("Empty folder")
    const file = item("Guide.md")
    expect(item("Project")).toHaveAttribute("aria-expanded", "true")
    expect(folder).not.toHaveAttribute("aria-expanded")
    expect(file).not.toHaveAttribute("aria-expanded")
    expect(folder).toHaveAccessibleName("Empty folder")
    expect(file).toHaveAccessibleName("Guide.md")
    expect(folder).toHaveAccessibleDescription("Folder")
    expect(file).toHaveAccessibleDescription("File")
    expect(folder.querySelector('[data-file-kind="directory"]')).toBeInTheDocument()
    expect(file.querySelector('[data-file-kind="file"]')).toBeInTheDocument()
    await user.click(within(folder).getByText("Empty folder"))
    expect(select).toHaveBeenCalledExactlyOnceWith("empty", {
      entry: entries[0].children[1],
      ancestors: [entries[0]],
      path: ["Project", "Empty folder"],
    })
  })

  it("supports localized type descriptions without changing names", () => {
    render(
      <FileTree
        entries={[entries[0].children[1], entries[0].children[0].children[0]]}
        typeLabels={{ directory: "Ordner", file: "Datei" }}
      />,
    )
    expect(screen.getByRole("treeitem", { name: "Empty folder" })).toHaveAccessibleDescription("Ordner")
    expect(screen.getByRole("treeitem", { name: "Guide.md" })).toHaveAccessibleDescription("Datei")
  })

  it("uses current ancestry after a file moves and keeps focus on an empty update", async () => {
    const user = userEvent.setup()
    const select = vi.fn()
    const { rerender } = render(
      <FileTree entries={entries} selectedId="archive" onSelectedChange={select} />,
    )
    await user.tab()
    const tree = screen.getByRole("tree")
    expect(tree).toHaveFocus()
    const guide = entries[0].children[0].children[0]
    rerender(
      <FileTree
        entries={[{ ...entries[1], children: [guide] }]}
        expandedIds={["archive"]}
        selectedId="archive"
        onSelectedChange={select}
      />,
    )
    await user.keyboard("{ArrowDown}{Enter}")
    expect(select).toHaveBeenCalledExactlyOnceWith("guide", {
      entry: guide,
      ancestors: [{ ...entries[1], children: [guide] }],
      path: ["Archive", "Guide.md"],
    })
    rerender(<FileTree entries={[]} onSelectedChange={select} />)
    expect(screen.getByRole("group", { name: "Files" })).toHaveFocus()
    expect(screen.getByText("No items")).toBeVisible()
  })
})
