import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import {
  AudioRecorder,
  Calendar,
  FileDropzone,
  ImageCropper,
  LimoLocaleProvider,
  MultiStepForm,
  TeamAccess,
  VoiceConversation,
  type LimoLocale,
} from "@limo-ui/react"

it("retains dropped files and translates existing validation errors on locale switch", () => {
  const change = vi.fn()
  const viewFor = (locale: LimoLocale) => (
    <LimoLocaleProvider locale={locale}>
      <FileDropzone accept=".txt" maxFiles={2} onValueChange={change} />
    </LimoLocaleProvider>
  )
  const view = render(viewFor("en"))
  const valid = new File(["ok"], "notes.txt")
  const invalid = new File(["invalid"], "run.exe")
  fireEvent.drop(screen.getByRole("button", { name: "Drop files here or choose files" }), {
    dataTransfer: { files: [valid, invalid] },
  })
  expect(change).toHaveBeenCalledExactlyOnceWith([valid])
  expect(screen.getByRole("alert")).toHaveTextContent("run.exe: Unsupported file type.")
  view.rerender(viewFor("zh-CN"))
  expect(screen.getByText("notes.txt")).toBeVisible()
  expect(screen.getByRole("alert")).toHaveTextContent("run.exe：不支持的文件类型。")
  fireEvent.click(screen.getByRole("button", { name: "移除 notes.txt" }))
  expect(change).toHaveBeenLastCalledWith([])
})

it("localizes built-in save errors while retaining caller validation messages", async () => {
  const onComplete = vi.fn().mockRejectedValue(new Error("private detail"))
  const steps = [{ label: "Caller step", content: <input name="name" defaultValue="Caller value" /> }]
  const form = (locale: LimoLocale) => (
    <LimoLocaleProvider locale={locale}>
      <MultiStepForm steps={steps} onComplete={onComplete} />
    </LimoLocaleProvider>
  )
  const view = render(form("en"))
  fireEvent.click(screen.getByRole("button", { name: "Finish" }))
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn’t save this step. Please try again."),
  )
  view.rerender(form("zh-CN"))
  expect(screen.getByRole("alert")).toHaveTextContent("无法保存此步骤，请重试。")
  expect(screen.getByRole("textbox")).toHaveValue("Caller value")
  expect(screen.getByRole("button", { name: "完成" })).toBeVisible()
})

it("relabels crop controls in place, keeping focus and range value", () => {
  const crop = vi.fn()
  const view = render(
    <LimoLocaleProvider locale="en">
      <ImageCropper src="/fixture.png" alt="Caller image" onCrop={crop} />
    </LimoLocaleProvider>,
  )
  const zoom = screen.getByRole("slider", { name: "Zoom" })
  fireEvent.change(zoom, { target: { value: "2" } })
  zoom.focus()
  view.rerender(
    <LimoLocaleProvider locale="zh-CN">
      <ImageCropper src="/fixture.png" alt="Caller image" onCrop={crop} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("slider", { name: "缩放" })).toBe(zoom)
  expect(zoom).toHaveFocus()
  expect(zoom).toHaveValue("2")
  expect(screen.getByAltText("Caller image")).toBeVisible()
})

it("retains recorder error and caller voice error while updating stock labels", () => {
  vi.stubGlobal("MediaRecorder", undefined)
  try {
    const call = vi.fn()
    const voice = (locale: LimoLocale) => (
      <LimoLocaleProvider locale={locale}>
        <AudioRecorder onRecording={call} />
        <VoiceConversation state="error" error="Caller error" onStart={call} onStop={call} />
      </LimoLocaleProvider>
    )
    const view = render(voice("en"))
    fireEvent.click(screen.getByRole("button", { name: "Record audio" }))
    expect(screen.getByText("Recording is unavailable in this browser.")).toBeVisible()
    view.rerender(voice("zh-CN"))
    expect(screen.getByText("此浏览器不支持录音。")).toBeVisible()
    expect(screen.getByText("Caller error")).toBeVisible()
    expect(screen.getByRole("button", { name: "开始对话" })).toBeVisible()
    expect(call).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
  }
})

it("keeps selected calendar dates and respects caller labels in Chinese", () => {
  const start = new Date(2026, 2, 11)
  const change = vi.fn()
  const calendar = (locale: LimoLocale) => (
    <LimoLocaleProvider locale={locale}>
      <Calendar defaultValue={start} onValueChange={change} labels={{ labelNext: () => "Caller next" }} />
    </LimoLocaleProvider>
  )
  const view = render(calendar("en"))
  const day = (n: number) => within(screen.getByRole("grid")).getByText(String(n), { selector: "button" })
  fireEvent.click(day(12))
  expect(change).toHaveBeenCalledWith(new Date(2026, 2, 12))
  view.rerender(calendar("zh-CN"))
  expect(day(12).closest("td")).toHaveAttribute("aria-selected", "true")
  expect(day(12)).toHaveAccessibleName(/已选中/)
  expect(screen.getByRole("button", { name: "Caller next" })).toBeVisible()
  expect(screen.getByRole("button", { name: "前往上个月" })).toBeVisible()
})

it("keeps caller role strings and team titles while localizing owned team controls", () => {
  render(
    <LimoLocaleProvider locale="zh-CN">
      <TeamAccess
        title="Host team"
        members={[{ id: "a", name: "Ada", role: "Custom role", readOnly: true }]}
        roles={[]}
        onInvite={vi.fn()}
      />
    </LimoLocaleProvider>,
  )
  expect(screen.getByText("Host team")).toBeVisible()
  expect(screen.getByText("Custom role")).toBeVisible()
  expect(screen.getByRole("button", { name: "邀请" })).toBeVisible()
})
