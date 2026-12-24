import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { AITask, FileTree, LimoLocaleProvider, WorkflowSurface } from "@limo-ui/react"

describe("workflow stock localization", () => {
  it("translates task progress and built-in actions, retaining caller titles", () => {
    const steps = [{ id: "a", label: "Custom step", status: "running" }] as const
    const pause = vi.fn()
    const { rerender } = render(<AITask title="Caller task" steps={steps} onPause={pause} />)
    expect(screen.getByRole("button", { name: "Pause task" })).toBeVisible()
    rerender(
      <LimoLocaleProvider locale="zh-CN">
        <AITask title="Caller task" steps={steps} onPause={pause} />
      </LimoLocaleProvider>,
    )
    expect(screen.getByRole("button", { name: "暂停任务" })).toBeVisible()
    expect(screen.getByRole("status")).toHaveTextContent("已完成 0/1")
    expect(screen.getByText("Caller task")).toBeVisible()
    expect(screen.getByText("Custom step")).toBeVisible()
  })

  it("localizes default file-tree types without changing names or caller overrides", () => {
    const entries = [
      {
        id: "dir",
        kind: "directory",
        name: "src",
        children: [{ id: "a", kind: "file", name: "start.ts" }],
      },
    ] as const
    const { rerender } = render(
      <LimoLocaleProvider locale="zh-CN">
        <FileTree entries={entries} defaultExpandedIds={["dir"]} />
      </LimoLocaleProvider>,
    )
    expect(screen.getByRole("tree", { name: "文件" })).toBeVisible()
    expect(screen.getByRole("treeitem", { name: "src start.ts" })).toHaveAccessibleDescription("文件夹")
    expect(screen.getByRole("treeitem", { name: "start.ts" })).toHaveAccessibleDescription("文件")
    rerender(
      <LimoLocaleProvider locale="zh-CN">
        <FileTree
          entries={entries}
          label="Custom tree"
          typeLabels={{ file: "Custom description" }}
          defaultExpandedIds={["dir"]}
        />
      </LimoLocaleProvider>,
    )
    expect(screen.getByRole("tree", { name: "Custom tree" })).toBeVisible()
    expect(screen.getByRole("treeitem", { name: "start.ts" })).toHaveAccessibleDescription(
      "Custom description",
    )
  })

  it("translates a connection port while keeping node labels and caller group labels", () => {
    const nodes = [{ id: "node", label: "Custom node", x: 30, y: 30 }]
    const { rerender } = render(
      <WorkflowSurface nodes={nodes} edges={[]} onConnect={vi.fn()} onSourceChange={vi.fn()} />,
    )
    expect(screen.getByRole("button", { name: "Connect from Custom node" })).toBeVisible()
    rerender(
      <LimoLocaleProvider locale="zh-CN">
        <WorkflowSurface
          nodes={nodes}
          edges={[]}
          onConnect={vi.fn()}
          onSourceChange={vi.fn()}
          label="Custom canvas"
        />
      </LimoLocaleProvider>,
    )
    expect(screen.getByRole("group", { name: "Custom canvas" })).toBeVisible()
    expect(screen.getByRole("button", { name: "从 Custom node 连接" })).toBeVisible()
    expect(screen.getByRole("button", { name: "Custom node" })).toBeVisible()
  })
})
