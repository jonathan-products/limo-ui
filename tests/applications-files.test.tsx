import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { LimoLocaleProvider } from "../src/locale"
import {
  CodeBlock,
  DiffViewer,
  FileBrowser,
  FilePreview,
  InlineEdit,
  LogExplorer,
  UploadQueue,
} from "../src/applications/files"

it("navigates folders and opens files through the host callback", async () => {
  const user = userEvent.setup()
  const openFile = vi.fn()
  render(
    <FileBrowser
      label="Drive"
      items={[
        {
          id: "folder",
          name: "Documents",
          kind: "folder",
          children: [{ id: "notes", name: "Notes.txt", kind: "file" }],
        },
      ]}
      onFileOpen={openFile}
    />,
  )
  await user.click(screen.getByRole("button", { name: "Documents" }))
  await user.click(screen.getByRole("button", { name: "Notes.txt" }))
  expect(openFile).toHaveBeenCalledWith({ id: "notes", name: "Notes.txt", kind: "file" })
  await user.click(screen.getByRole("button", { name: "Drive" }))
  expect(screen.getByRole("button", { name: "Documents" })).toBeVisible()
})

it("describes same-name items by kind and keeps the keyboard at the opened folder", async () => {
  const user = userEvent.setup()
  render(
    <FileBrowser
      label="Drive"
      items={[
        { id: "file", name: "Project", kind: "file" },
        {
          id: "folder",
          name: "Project",
          kind: "folder",
          children: [{ id: "notes", name: "Notes.txt", kind: "file" }],
        },
      ]}
    />,
  )
  const [file, folder] = screen.getAllByRole("button", { name: "Project" })
  expect(file).toHaveAccessibleDescription("File")
  expect(folder).toHaveAccessibleDescription("Folder")
  folder.focus()
  await user.keyboard("{Enter}")
  const path = screen.getByRole("navigation", { name: "Folder path" })
  expect(within(path).getByRole("button", { name: "Project" })).toHaveFocus()
  await user.tab()
  expect(screen.getByRole("button", { name: "Notes.txt" })).toHaveFocus()
})

it("keeps the folder name and focus in an empty directory with localized type labels", async () => {
  const user = userEvent.setup()
  render(
    <FileBrowser
      label="Drive"
      typeLabels={{ folder: "Ordner" }}
      items={[{ id: "empty", name: "Music", kind: "folder", children: [] }]}
    />,
  )
  const folder = screen.getByRole("button", { name: "Music" })
  folder.focus()
  await user.keyboard("{Enter}")
  expect(screen.getByRole("button", { name: "Music" })).toHaveFocus()
  await user.tab({ shift: true })
  await user.keyboard("{Enter}")
  expect(screen.getByRole("button", { name: "Music" })).toHaveAccessibleDescription("Ordner")
})

it("reports progress and offers status-specific queue actions", async () => {
  const user = userEvent.setup()
  const cancel = vi.fn()
  const retry = vi.fn()
  render(
    <UploadQueue
      label="Uploads"
      uploads={[
        { id: "a", name: "Photo", status: "uploading", progress: 15 },
        { id: "b", name: "Sketch", status: "failed", error: "Connection lost" },
      ]}
      onCancel={cancel}
      onRetry={retry}
    />,
  )
  expect(screen.getByRole("progressbar", { name: "Photo" })).toHaveAttribute("aria-valuenow", "15")
  await user.click(screen.getByRole("button", { name: "Cancel Photo" }))
  await user.click(screen.getByRole("button", { name: "Retry Sketch" }))
  expect(cancel).toHaveBeenCalledWith("a")
  expect(retry).toHaveBeenCalledWith("b")
})

it("renders literal text and only embeds permitted image URLs", () => {
  const { rerender, container } = render(
    <FilePreview file={{ name: "Notes", type: "text", text: "<script>alert(1)</script>" }} />,
  )
  expect(screen.getByText("<script>alert(1)</script>")).toBeVisible()
  expect(container.querySelector("script")).toBeNull()
  rerender(<FilePreview file={{ name: "Cover", type: "image", src: "javascript:alert(1)" }} />)
  expect(screen.queryByRole("img")).toBeNull()
  rerender(<FilePreview file={{ name: "Cover", type: "image", src: "/cover.webp" }} />)
  expect(screen.getByRole("img", { name: "Cover" })).toHaveAttribute("src", "/cover.webp")
})

it("saves validated inline edits and leaves the previous value on cancellation", async () => {
  const user = userEvent.setup()
  const save = vi.fn(async () => {})
  render(<InlineEdit label="Project name" defaultValue="Studio" onSave={save} />)
  await user.click(screen.getByRole("button", { name: "Edit Project name" }))
  const input = screen.getByRole("textbox", { name: "Project name" })
  await user.clear(input)
  await user.type(input, "  Library  {Enter}")
  expect(save).toHaveBeenCalledWith("Library")
  await user.click(await screen.findByRole("button", { name: "Edit Project name" }))
  const reopened = screen.getByRole("textbox", { name: "Project name" })
  await user.clear(reopened)
  await user.type(reopened, "Cancelled{Escape}")
  expect(screen.getByRole("button", { name: "Edit Project name" })).toHaveTextContent("Library")
})

it("shows code as plain text with an explicit copy action", async () => {
  const user = userEvent.setup()
  const copy = vi.fn(async () => {})
  render(
    <CodeBlock
      code={"const title = '<draft>'\nexport { title }"}
      language="TypeScript"
      filename="title.ts"
      onCopy={copy}
    />,
  )
  expect(screen.getByText("title.ts")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "Copy code" }))
  expect(copy).toHaveBeenCalledWith("const title = '<draft>'\nexport { title }")
  expect(await screen.findByText("Copied")).toBeVisible()
})

it("distinguishes unchanged, removed and added lines", () => {
  render(<DiffViewer before={"title\nold value\nfooter"} after={"title\nnew value\nfooter"} />)
  expect(screen.getByText("old value").closest("tr")).toHaveAttribute("data-change", "removed")
  expect(screen.getByText("new value").closest("tr")).toHaveAttribute("data-change", "added")
  expect(screen.getByText("footer").closest("tr")).toHaveAttribute("data-change", "same")
})

it("filters logs and retains the previous snapshot while paused", async () => {
  const user = userEvent.setup()
  const info = { id: "a", time: "09:00", level: "info" as const, message: "Workspace ready" }
  const warn = { id: "b", time: "09:02", level: "warning" as const, message: "Retrying a sync" }
  const { rerender } = render(<LogExplorer label="Run logs" entries={[info]} />)
  const region = screen.getByRole("region", { name: "Run logs" })
  await user.click(within(region).getByRole("button", { name: "Pause" }))
  rerender(<LogExplorer label="Run logs" entries={[info, warn]} />)
  expect(within(region).queryByText("Retrying a sync")).toBeNull()
  await user.click(within(region).getByRole("button", { name: "Resume" }))
  expect(within(region).getByText("Retrying a sync")).toBeVisible()
  fireEvent.change(within(region).getByRole("combobox", { name: "Level" }), {
    target: { value: "warning" },
  })
  expect(within(region).queryByText("Workspace ready")).toBeNull()
})

it("shows an invalid or failed edit without losing the draft", async () => {
  const user = userEvent.setup()
  const save = vi.fn(async () => {
    throw new Error("offline")
  })
  render(
    <InlineEdit
      label="Name"
      value="Original"
      onSave={save}
      validate={(value) => (value === "Invalid" ? "Try another name" : undefined)}
    />,
  )
  await user.click(screen.getByRole("button", { name: "Edit Name" }))
  const field = screen.getByRole("textbox", { name: "Name" })
  await user.clear(field)
  await user.keyboard("{Enter}")
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a value.")
  await user.type(field, "Invalid{Enter}")
  expect(screen.getByRole("alert")).toHaveTextContent("Try another name")
  await user.clear(field)
  await user.type(field, "Revised{Enter}")
  expect(await screen.findByText("Could not save this change. Try again.")).toBeVisible()
  expect(field).toHaveValue("Revised")
  await user.click(screen.getByRole("button", { name: "Cancel" }))
  expect(screen.getByRole("button", { name: "Edit Name" })).toHaveFocus()
})

it("follows the latest log conditionally and clears the view when the query matches nothing", async () => {
  const user = userEvent.setup()
  render(
    <LogExplorer
      label="Run logs"
      entries={[{ id: "a", time: "09:00", level: "debug", message: "Ready" }]}
    />,
  )
  const list = screen.getByRole("list", { name: "Log entries" })
  Object.defineProperty(list, "scrollHeight", { configurable: true, value: 1200 })
  Object.defineProperty(list, "clientHeight", { configurable: true, value: 100 })
  const button = screen.getByRole("button", { name: "Follow latest" })
  await user.click(button)
  expect(button).toHaveAttribute("aria-pressed", "true")
  fireEvent.scroll(list, { target: { scrollTop: 10 } })
  expect(button).toHaveAttribute("aria-pressed", "false")
  await user.type(screen.getByRole("searchbox", { name: "Search logs" }), "missing")
  expect(screen.getByText("No matching logs.")).toBeVisible()
})

it("preserves nested breadcrumbs and makes an empty folder explicit", async () => {
  const user = userEvent.setup()
  render(
    <FileBrowser
      label="Files"
      items={[
        {
          id: "work",
          name: "Work",
          kind: "folder",
          detail: "1 folder",
          children: [{ id: "new", name: "New", kind: "folder", children: [] }],
        },
      ]}
    />,
  )
  await user.click(screen.getByRole("button", { name: "Work" }))
  await user.click(screen.getByRole("button", { name: "New" }))
  expect(screen.getByRole("status")).toHaveTextContent("This folder is empty.")
  await user.click(screen.getByRole("button", { name: "Work" }))
  expect(screen.getByRole("button", { name: "New" })).toBeVisible()
})

it("previews audio and handles missing or invalid media", () => {
  const { container, rerender } = render(<FilePreview />)
  expect(screen.getByRole("status")).toHaveTextContent("Choose a file")
  rerender(
    <FilePreview file={{ type: "audio", name: "Clip", src: "blob:https://limo.example/recording" }} />,
  )
  expect(container.querySelector("audio")).toHaveAttribute("aria-label", "Clip")
  rerender(
    <FilePreview file={{ type: "video", name: "Preview", src: "https://cdn.example.test/video.mp4" }} />,
  )
  expect(container.querySelector("video")).toHaveAttribute("controls")
  rerender(<FilePreview file={{ type: "image", name: "Bad URL", src: "http://[" }} />)
  expect(screen.getByRole("status")).toHaveTextContent("Preview unavailable")
})

it("localizes code copy and diff chrome without changing source or caller labels", async () => {
  const user = userEvent.setup()
  const source = 'const text = "Changes";'
  const onCopy = vi.fn(async () => {})
  const { rerender } = render(
    <LimoLocaleProvider locale="zh-CN">
      <CodeBlock code={source} language="TypeScript" filename="title.ts" onCopy={onCopy} />
      <DiffViewer before="Old" after="New" />
    </LimoLocaleProvider>,
  )
  expect(screen.getByLabelText("TypeScript 代码")).toHaveTextContent(source)
  expect(screen.getByText("title.ts")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "复制代码" }))
  expect(onCopy).toHaveBeenCalledWith(source)
  expect(await screen.findByText("已复制")).toBeVisible()
  const diff = screen.getByRole("region", { name: "更改" })
  expect(within(diff).getByRole("columnheader", { name: "原行号" })).toBeVisible()
  expect(within(diff).getByText("Old", { selector: "code" })).toBeVisible()
  expect(within(diff).getByText("New", { selector: "code" })).toBeVisible()
  expect(within(diff).getByText("新增：")).toBeInTheDocument()
  expect(within(diff).getByText("删除：")).toBeInTheDocument()
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <CodeBlock code={source} copyLabel="Custom copy" />
      <DiffViewer before="" after="" label="Custom diff" emptyMessage="Custom empty state" />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("button", { name: "Custom copy" })).toBeVisible()
  expect(screen.getByText("Custom empty state")).toBeVisible()
  expect(screen.getByRole("region", { name: "Custom diff" })).toBeVisible()
})

it("keeps inline edit drafts and host validation strings during a locale switch", async () => {
  const user = userEvent.setup()
  const validate = (value: string) => (value === "Invalid" ? "Host validation text" : undefined)
  const { rerender } = render(
    <LimoLocaleProvider locale="zh-CN">
      <InlineEdit label="Name" validate={validate} />
    </LimoLocaleProvider>,
  )
  await user.click(screen.getByRole("button", { name: "编辑 Name" }))
  const input = screen.getByRole("textbox", { name: "Name" })
  await user.keyboard("{Enter}")
  expect(screen.getByRole("alert")).toHaveTextContent("请输入内容。")
  rerender(
    <LimoLocaleProvider locale="en">
      <InlineEdit label="Name" validate={validate} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a value.")
  await user.type(input, "Invalid{Enter}")
  expect(screen.getByRole("alert")).toHaveTextContent("Host validation text")
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <InlineEdit label="Name" validate={validate} />
    </LimoLocaleProvider>,
  )
  expect(input).toHaveValue("Invalid")
  expect(screen.getByRole("alert")).toHaveTextContent("Host validation text")
  expect(screen.getByRole("button", { name: "保存" })).toBeVisible()
  expect(screen.getByRole("button", { name: "取消" })).toBeVisible()
})

it("localizes file controls and paused log presentation without changing the raw snapshot", async () => {
  const user = userEvent.setup()
  const initial = {
    id: "one",
    level: "warning" as const,
    time: "09:00",
    message: "Raw warning",
    searchAliases: ["原始警告"],
  }
  const next = { id: "two", level: "warning" as const, time: "09:01", message: "New warning" }
  const opened = vi.fn()
  function View({ chinese, added }: { chinese: boolean; added: boolean }) {
    return (
      <LimoLocaleProvider locale={chinese ? "zh-CN" : "en"}>
        <FileBrowser
          label="Drive"
          items={[
            {
              id: "folder",
              kind: "folder",
              name: chinese ? "文档" : "Documents",
              children: [{ id: "file", kind: "file", name: "Raw.txt" }],
            },
          ]}
          onFileOpen={opened}
        />
        <LogExplorer
          label="Logs"
          entries={added ? [initial, next] : [initial]}
          renderMessage={(entry) => (chinese && entry.id === "one" ? "原始警告" : entry.message)}
        />
      </LimoLocaleProvider>
    )
  }
  const { rerender } = render(<View chinese={false} added={false} />)
  await user.click(screen.getByRole("button", { name: "Documents" }))
  const raw = screen.getByRole("button", { name: "Raw.txt" })
  await user.selectOptions(screen.getByRole("combobox", { name: "Level" }), "warning")
  await user.click(screen.getByRole("button", { name: "Pause" }))
  await user.type(screen.getByRole("searchbox", { name: "Search logs" }), "Raw warning")
  rerender(<View chinese added />)
  expect(screen.getByRole("navigation", { name: "文件夹路径" })).toHaveTextContent("文档")
  expect(raw).toBe(screen.getByRole("button", { name: "Raw.txt" }))
  expect(raw).toHaveAccessibleDescription("文件")
  await user.click(raw)
  expect(opened).toHaveBeenCalledWith({ id: "file", kind: "file", name: "Raw.txt" })
  expect(screen.getByRole("combobox", { name: "级别" })).toHaveValue("warning")
  expect(screen.getByRole("searchbox", { name: "搜索日志" })).toHaveValue("Raw warning")
  expect(screen.getByRole("button", { name: "继续" })).toBeVisible()
  expect(screen.getByText("原始警告")).toBeVisible()
  await user.clear(screen.getByRole("searchbox", { name: "搜索日志" }))
  expect(screen.queryByText("New warning")).not.toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "继续" }))
  expect(screen.getByText("New warning")).toBeVisible()
  expect(initial.message).toBe("Raw warning")
})

it("follows a controlled value until the first edit and never saves a stale translation", async () => {
  const user = userEvent.setup()
  const save = vi.fn()
  const view = (value: string) => <InlineEdit label="Name" value={value} onSave={save} />
  const { rerender } = render(view("灯塔"))
  await user.click(screen.getByRole("button", { name: "Edit Name" }))
  const input = screen.getByRole("textbox", { name: "Name" })
  rerender(view("Lighthouse"))
  expect(input).toHaveValue("Lighthouse")
  await user.keyboard("{Enter}")
  expect(save).not.toHaveBeenCalled()
  await user.click(screen.getByRole("button", { name: "Edit Name" }))
  const draft = screen.getByRole("textbox", { name: "Name" })
  await user.clear(draft)
  rerender(view("灯塔"))
  expect(draft).toHaveValue("")
  await user.type(draft, "Atlas")
  rerender(view("Lighthouse"))
  expect(draft).toHaveValue("Atlas")
  await user.keyboard("{Enter}")
  expect(save).toHaveBeenCalledExactlyOnceWith("Atlas")
})
