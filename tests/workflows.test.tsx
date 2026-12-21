import { createRef } from "react"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { FileDropzone } from "../src/workflows/FileDropzone.js"
import { MultiStepForm } from "../src/workflows/MultiStepForm.js"
import { Stepper } from "../src/workflows/Stepper.js"

const steps = [
  { label: "Account", content: <input aria-label="Full name" name="name" required /> },
  { label: "Workspace", content: <input aria-label="Workspace name" name="workspace" /> },
  { label: "Review", content: <p>Looks good?</p> },
]
const labels = steps.map((step) => step.label)
const button = (name: string | RegExp) => screen.getByRole("button", { name })

describe("Stepper", () => {
  it("marks the current step and makes only previous steps actionable", async () => {
    const change = vi.fn()
    render(<Stepper steps={labels} current={1} onStepChange={change} />)
    expect(screen.getByText("Workspace").closest("li")).toHaveAttribute("aria-current", "step")
    expect(screen.getAllByRole("button")).toHaveLength(1)
    const user = userEvent.setup()
    await user.tab()
    await user.keyboard("{Enter}")
    expect(change).toHaveBeenCalledWith(0)
  })
  it("works as a noninteractive progress indicator", () => {
    render(<Stepper steps={labels} current={2} />)
    expect(screen.queryByRole("button")).toBeNull()
    expect(screen.getAllByRole("listitem")).toHaveLength(3)
  })
  it("rejects out-of-bounds steps", () => {
    expect(() => render(<Stepper steps={labels} current={-1} />)).toThrow(RangeError)
    expect(() => render(<MultiStepForm steps={[]} onComplete={vi.fn()} />)).toThrow(RangeError)
  })
})

describe("MultiStepForm", () => {
  it("validates active fields, retains entries through navigation and submits all data", async () => {
    const finish = vi.fn()
    const user = userEvent.setup()
    const ref = createRef<HTMLFormElement>()
    render(<MultiStepForm ref={ref} steps={steps} onComplete={finish} />)
    expect(ref.current).toBeInTheDocument()
    expect(button("Back")).toBeDisabled()
    await user.click(button("Continue"))
    expect(screen.getByRole("textbox")).toBeInvalid()
    expect(finish).not.toHaveBeenCalled()
    await user.type(screen.getByRole("textbox"), "Ada{Enter}")
    const field = await screen.findByRole("textbox", { name: "Workspace name" })
    await user.type(field, "Quiet")
    await user.click(button("Back"))
    expect(screen.getByRole("textbox")).toHaveValue("Ada")
    await user.click(button("Continue"))
    expect(screen.getByRole("textbox")).toHaveValue("Quiet")
    await user.click(button("Continue"))
    await user.click(button(/Account/))
    await user.click(button("Continue"))
    await user.click(button("Continue"))
    await user.click(button("Finish"))
    expect(finish).toHaveBeenCalledOnce()
    expect(Object.fromEntries(finish.mock.calls[0][0])).toEqual({ name: "Ada", workspace: "Quiet" })
  })
  it("supports controlled steps, async validation and custom button labels", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const validate = async (data: FormData) =>
      data.get("workspace") === "Limo" ? undefined : "Name unavailable"
    const props = {
      steps: [steps[0], { ...steps[1], validate }, steps[2]],
      current: 1,
      onStepChange: change,
      onComplete: vi.fn(),
      backLabel: "Previous",
      nextLabel: "Next",
      submitLabel: "Create",
    }
    const { rerender } = render(<MultiStepForm {...props} />)
    await user.click(button("Next"))
    expect(await screen.findByRole("alert")).toHaveTextContent("Name unavailable")
    expect(change).not.toHaveBeenCalled()
    await user.type(screen.getByRole("textbox"), "Limo")
    await user.click(button("Next"))
    expect(change).toHaveBeenLastCalledWith(2)
    expect(screen.getByRole("textbox")).toHaveValue("Limo")
    rerender(<MultiStepForm {...props} current={2} />)
    expect(button("Create")).toBeEnabled()
    await user.click(button("Previous"))
    expect(change).toHaveBeenLastCalledWith(1)
  })
  it("keeps progress on the current step until async validation succeeds", async () => {
    let resolveValidation!: (message?: string) => void
    const validate = () =>
      new Promise<string | void>((resolve) => {
        resolveValidation = resolve
      })
    const user = userEvent.setup()
    render(
      <MultiStepForm
        steps={[steps[0], { ...steps[1], validate }, steps[2]]}
        defaultCurrent={1}
        onComplete={vi.fn()}
      />,
    )
    const [, workspace, review] = screen.getAllByRole("listitem")
    await user.click(button("Continue"))
    expect(button("Continue")).toBeDisabled()
    expect(workspace).toHaveAttribute("aria-current", "step")
    expect(workspace).not.toHaveAttribute("data-complete")
    await act(async () => resolveValidation("Name unavailable"))
    expect(screen.getByRole("alert")).toHaveTextContent("Name unavailable")
    expect(workspace).toHaveAttribute("aria-current", "step")
    expect(workspace).not.toHaveAttribute("data-complete")

    await user.click(button("Continue"))
    expect(workspace).toHaveAttribute("aria-current", "step")
    expect(workspace).not.toHaveAttribute("data-complete")
    await act(async () => resolveValidation())
    expect(workspace).toHaveAttribute("data-complete", "true")
    expect(review).toHaveAttribute("aria-current", "step")
  })
  it("ignores delayed validation after the active step changes or the form is unmounted", async () => {
    let finish!: () => void
    const validation = new Promise<void>((resolve) => {
      finish = resolve
    })
    const onStepChange = vi.fn()
    const onComplete = vi.fn()
    const validate = () => validation
    const props = {
      steps: [
        { ...steps[1], validate },
        { ...steps[2], validate },
      ],
      onStepChange,
      onComplete,
    }
    const { rerender, unmount } = render(<MultiStepForm {...props} current={0} />)
    await userEvent.click(button("Continue"))
    expect(button("Continue")).toBeDisabled()
    rerender(<MultiStepForm {...props} current={1} />)
    expect(button("Finish")).toBeEnabled()
    await userEvent.click(button("Finish"))
    unmount()
    await act(async () => {
      finish()
      await validation
    })
    expect(onStepChange).not.toHaveBeenCalled()
    expect(onComplete).not.toHaveBeenCalled()
  })
  it("returns to an invalid required field when opening a later step directly", async () => {
    const submit = vi.fn()
    render(<MultiStepForm steps={steps} defaultCurrent={2} onComplete={submit} />)
    await userEvent.click(button("Finish"))
    expect(screen.getByRole("textbox")).toBeInvalid()
    expect(submit).not.toHaveBeenCalled()
  })
  it("blocks duplicate submissions and recovers from rejected promises without leaking errors", async () => {
    let fail!: (reason: Error) => void
    const submit = vi.fn().mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          fail = reject
        }),
    )
    const { container } = render(
      <MultiStepForm steps={steps.slice(1)} defaultCurrent={1} onComplete={submit} />,
    )
    const form = container.querySelector("form")!
    fireEvent.submit(form)
    await waitFor(() => expect(submit).toHaveBeenCalledOnce())
    expect(button("Back")).toBeDisabled()
    fireEvent.submit(form)
    fail(new Error("private details"))
    expect(await screen.findByRole("alert")).toHaveTextContent(/try again/i)
    expect(screen.getByRole("alert")).not.toHaveTextContent("private details")
    expect(submit).toHaveBeenCalledOnce()
    fireEvent.submit(form)
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(2))
  })
})

function file(name: string, type = "", bytes = 1) {
  return new File(["a".repeat(bytes)], name, { type, lastModified: 0 })
}
const drop = (...files: File[]) => fireEvent.drop(button(/choose files/i), { dataTransfer: { files } })

describe("FileDropzone", () => {
  it("selects files through the keyboard-accessible button and removes them", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const { container } = render(<FileDropzone onValueChange={change} />)
    const input = container.querySelector("input")!
    const click = vi.spyOn(input, "click")
    await user.tab()
    await user.keyboard("{Enter}")
    expect(click).toHaveBeenCalledOnce()
    const doc = file("notes.txt", "text/plain")
    await user.upload(input, doc)
    expect(change).toHaveBeenCalledWith([doc])
    expect(screen.getByText("notes.txt")).toBeInTheDocument()
    await user.click(button(/Remove notes.txt/))
    expect(change).toHaveBeenLastCalledWith([])
    expect(screen.queryByText("notes.txt")).toBeNull()
    expect(button(/choose files/i)).toHaveFocus()
    await user.upload(input, doc)
    expect(change).toHaveBeenCalledTimes(3)
  })
  it("accepts extensions, exact MIME and wildcards, reports invalid, oversized and extra files", () => {
    const change = vi.fn()
    render(
      <FileDropzone
        accept=" .TXT, image/*, application/pdf"
        maxFiles={3}
        maxSize={6}
        onValueChange={change}
      />,
    )
    const docs = [file("memo.txt"), file("cloud.png", "image/png"), file("brief", "application/pdf", 6)]
    const zone = button(/choose files/i)
    fireEvent.dragOver(zone)
    expect(zone).toHaveAttribute("data-dragging")
    fireEvent.dragLeave(zone)
    expect(zone).not.toHaveAttribute("data-dragging")
    drop(file("run.exe"), file("big.txt", "", 7), ...docs, file("extra.txt"))
    expect(change).toHaveBeenCalledWith(docs)
    const alert = screen.getByRole("alert")
    expect(alert).toHaveTextContent("run.exe")
    expect(alert).toHaveTextContent("big.txt")
    expect(alert).toHaveTextContent("extra.txt")
    drop(file("other.txt"))
    expect(change).toHaveBeenCalledOnce()
  })
  it("respects controlled values, duplicate files, and disabled state", async () => {
    const change = vi.fn()
    const doc = file("plan.pdf", "application/pdf", 1024)
    const { rerender } = render(<FileDropzone value={[doc]} maxFiles={2} onValueChange={change} />)
    drop(doc)
    expect(screen.getByRole("alert")).toHaveTextContent(/already/i)
    expect(change).not.toHaveBeenCalled()
    drop(file("summary.txt"))
    expect(change).toHaveBeenCalledOnce()
    expect(screen.queryByText("summary.txt")).toBeNull()
    expect(screen.queryByRole("alert")).toBeNull()
    rerender(<FileDropzone value={[doc]} disabled onValueChange={change} />)
    expect(button(/Remove plan.pdf/)).toBeDisabled()
    drop(file("more.txt"))
    expect(change).toHaveBeenCalledOnce()
  })
  it("exposes the file trigger and describes size restrictions without duplicating the label", () => {
    const trigger = createRef<HTMLButtonElement>()
    render(<FileDropzone ref={trigger} maxSize={5 * 1024 ** 2} />)
    expect(trigger.current).toHaveAccessibleName("Drop files here or choose files")
    expect(trigger.current).toHaveAccessibleDescription("Up to 5 MB each")
  })
  it("rejects invalid limits", () => {
    expect(() => render(<FileDropzone maxFiles={0} />)).toThrow(RangeError)
    expect(() => render(<FileDropzone maxSize={-1} />)).toThrow(RangeError)
  })
})
