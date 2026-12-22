import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { ClarificationRequest } from "../src/ai/execution"

const questions = [
  {
    id: "store",
    question: "Where should sessions live?",
    options: [
      { id: "redis", label: "Redis" },
      { id: "db", label: "PostgreSQL" },
    ],
    allowCustom: true,
  },
  {
    id: "targets",
    question: "Which environments?",
    options: [
      { id: "dev", label: "Development" },
      { id: "prod", label: "Production" },
    ],
    multiple: true,
    allowCustom: true,
  },
  { id: "notes", question: "Any rollout notes?", required: false },
] as const

it("collects required radio, checkbox and custom answers in one payload", async () => {
  const user = userEvent.setup()
  const onSubmitAnswers = vi.fn()
  render(<ClarificationRequest questions={questions} onSubmitAnswers={onSubmitAnswers} />)
  const store = within(screen.getByRole("group", { name: /Where should sessions live/ }))
  const targets = within(screen.getByRole("group", { name: /Which environments/ }))
  const submit = screen.getByRole("button", { name: "Submit answers" })
  expect(screen.getByText("0 of 3 answered")).toBeInTheDocument()
  expect(submit).toBeDisabled()

  await user.click(store.getByRole("radio", { name: "Other…" }))
  const other = store.getByRole("textbox", { name: "Custom answer" })
  expect(other).toHaveFocus()
  await user.type(other, "   ")
  expect(screen.getByText("0 of 3 answered")).toBeInTheDocument()
  await user.type(other, "SQLite ")
  expect(screen.getByText("1 of 3 answered")).toBeInTheDocument()
  expect(submit).toBeDisabled()
  await user.clear(other)
  expect(screen.getByText("0 of 3 answered")).toBeInTheDocument()
  await user.type(other, " SQLite ")

  await user.click(targets.getByRole("checkbox", { name: "Development" }))
  await user.click(targets.getByRole("checkbox", { name: "Production" }))
  await user.click(targets.getByRole("checkbox", { name: "Other…" }))
  await user.type(targets.getByRole("textbox", { name: "Custom answer" }), "Preview")
  expect(screen.getByText("2 of 3 answered")).toBeInTheDocument()
  await user.click(submit)
  expect(onSubmitAnswers).toHaveBeenCalledExactlyOnceWith({
    store: { optionIds: [], custom: "SQLite" },
    targets: { optionIds: ["dev", "prod"], custom: "Preview" },
  })
})

it("resets drafts and allows opting out with unanswered required questions", async () => {
  const user = userEvent.setup()
  const onReset = vi.fn()
  const onSkip = vi.fn()
  const onSubmitAnswers = vi.fn()
  render(<ClarificationRequest {...{ questions, onReset, onSkip, onSubmitAnswers }} />)
  const reset = screen.getByRole("button", { name: "Reset answers" })
  expect(reset).toBeDisabled()
  await user.click(screen.getByRole("radio", { name: "Redis" }))
  expect(screen.getByText("1 of 3 answered")).toBeInTheDocument()
  await user.click(reset)
  expect(onReset).toHaveBeenCalledOnce()
  expect(screen.getByText("0 of 3 answered")).toBeInTheDocument()
  expect(screen.getByRole("radio", { name: "Redis" })).not.toBeChecked()
  expect(reset).toBeDisabled()
  await user.click(screen.getByRole("button", { name: "Skip & use defaults" }))
  expect(onSkip).toHaveBeenCalledOnce()
  expect(onSubmitAnswers).not.toHaveBeenCalled()
  expect(screen.getByText("Clarification skipped")).toHaveFocus()
  expect(screen.getByRole("radio", { name: "Redis" })).toBeDisabled()
})

it("locks busy inputs and retains answers through a host error and retry", async () => {
  const user = userEvent.setup()
  const props = { questions, onSkip: vi.fn(), onSubmitAnswers: vi.fn() }
  const { rerender } = render(<ClarificationRequest {...props} />)
  const redis = screen.getByRole("radio", { name: "Redis" })
  const dev = screen.getByRole("checkbox", { name: "Development" })
  await user.click(redis)
  await user.click(dev)
  await user.click(screen.getByRole("button", { name: "Submit answers" }))
  rerender(<ClarificationRequest {...props} busy />)
  expect(redis).toBeChecked()
  expect(redis).toBeDisabled()
  expect(dev).toBeDisabled()
  expect(screen.getByRole("button", { name: "Reset answers" })).toBeDisabled()
  expect(screen.getByRole("button", { name: "Skip & use defaults" })).toBeDisabled()
  expect(screen.getByRole("button", { name: "Submit answers" })).toHaveAttribute("aria-busy", "true")

  rerender(<ClarificationRequest {...props} error="The network was unavailable" />)
  expect(screen.getByRole("alert")).toHaveTextContent("The network was unavailable")
  expect(redis).toBeChecked()
  expect(dev).toBeChecked()
  await user.click(screen.getByRole("button", { name: "Submit answers" }))
  expect(props.onSubmitAnswers.mock.calls).toEqual([
    [{ store: { optionIds: ["redis"] }, targets: { optionIds: ["dev"] } }],
    [{ store: { optionIds: ["redis"] }, targets: { optionIds: ["dev"] } }],
  ])
  rerender(<ClarificationRequest {...props} answered />)
  expect(screen.getByText("Answers submitted")).toHaveFocus()
  expect(redis).toBeDisabled()
})

it("retains a present question past reordering but drops removed and replaced private drafts", async () => {
  const user = userEvent.setup()
  const onSubmitAnswers = vi.fn()
  const { rerender } = render(
    <ClarificationRequest questions={questions} onSubmitAnswers={onSubmitAnswers} />,
  )
  await user.click(screen.getByRole("radio", { name: "Redis" }))
  await user.click(screen.getByRole("checkbox", { name: "Production" }))
  rerender(
    <ClarificationRequest questions={[questions[1], questions[0]]} onSubmitAnswers={onSubmitAnswers} />,
  )
  expect(screen.getByText("2 of 2 answered")).toBeInTheDocument()
  rerender(<ClarificationRequest questions={[questions[0]]} onSubmitAnswers={onSubmitAnswers} />)
  rerender(<ClarificationRequest questions={questions} onSubmitAnswers={onSubmitAnswers} />)
  expect(screen.getByRole("radio", { name: "Redis" })).toBeChecked()
  expect(screen.getByRole("checkbox", { name: "Production" })).not.toBeChecked()
  rerender(
    <ClarificationRequest
      questions={[{ ...questions[0], question: "Where should the backup live?" }]}
      onSubmitAnswers={onSubmitAnswers}
    />,
  )
  expect(screen.getByRole("radio", { name: "Redis" })).not.toBeChecked()
})

it("handles empty batches and preserves an arbitrary identifier as an own answer key", async () => {
  const user = userEvent.setup()
  const onSubmitAnswers = vi.fn()
  const { rerender } = render(<ClarificationRequest questions={[]} onSubmitAnswers={onSubmitAnswers} />)
  expect(screen.getByText("No questions to answer.")).toBeInTheDocument()
  expect(screen.queryByRole("button", { name: "Submit answers" })).toBeNull()
  rerender(
    <ClarificationRequest
      questions={[{ id: "__proto__", question: "Enter a scope" }]}
      onSubmitAnswers={onSubmitAnswers}
    />,
  )
  await user.type(screen.getByRole("textbox", { name: "Answer" }), "An example")
  await user.click(screen.getByRole("button", { name: "Submit answers" }))
  const [answer] = onSubmitAnswers.mock.calls[0]!
  expect(Object.getPrototypeOf(answer)).toBeNull()
  expect(Object.hasOwn(answer, "__proto__")).toBe(true)
  expect(answer.__proto__).toEqual({ optionIds: [], custom: "An example" })
})

it("enforces the latest single-selection constraint when a host changes a question", async () => {
  const user = userEvent.setup()
  const onSubmitAnswers = vi.fn()
  const { rerender } = render(
    <ClarificationRequest questions={[questions[1]]} onSubmitAnswers={onSubmitAnswers} />,
  )
  await user.click(screen.getByRole("checkbox", { name: "Development" }))
  await user.click(screen.getByRole("checkbox", { name: "Production" }))

  await user.click(screen.getByRole("checkbox", { name: "Other…" }))
  rerender(
    <ClarificationRequest
      questions={[{ ...questions[1], multiple: false }]}
      onSubmitAnswers={onSubmitAnswers}
    />,
  )
  await user.click(screen.getByRole("button", { name: "Submit answers" }))
  expect(onSubmitAnswers).toHaveBeenCalledExactlyOnceWith({ targets: { optionIds: ["dev"] } })
  rerender(<ClarificationRequest questions={[questions[1]]} onSubmitAnswers={onSubmitAnswers} />)
  expect(screen.getByRole("checkbox", { name: "Development" })).toBeChecked()
  expect(screen.getByRole("checkbox", { name: "Production" })).not.toBeChecked()
})

it("keeps legal drafts and discards withdrawn presets and custom text before they return", async () => {
  const user = userEvent.setup()
  const onSubmitAnswers = vi.fn()
  const { rerender } = render(
    <ClarificationRequest questions={[questions[1]]} onSubmitAnswers={onSubmitAnswers} />,
  )
  await user.click(screen.getByRole("checkbox", { name: "Development" }))
  await user.click(screen.getByRole("checkbox", { name: "Production" }))
  await user.click(screen.getByRole("checkbox", { name: "Other…" }))
  await user.type(screen.getByRole("textbox", { name: "Custom answer" }), "Private preview")

  const disabledDevelopment = { ...questions[1].options[0], disabled: true }
  rerender(
    <ClarificationRequest
      questions={[
        { ...questions[1], options: [disabledDevelopment, questions[1].options[1]], allowCustom: false },
      ]}
      onSubmitAnswers={onSubmitAnswers}
    />,
  )
  rerender(<ClarificationRequest questions={[questions[1]]} onSubmitAnswers={onSubmitAnswers} />)
  expect(screen.getByRole("checkbox", { name: "Production" })).toBeChecked()
  expect(screen.getByRole("checkbox", { name: "Development" })).not.toBeChecked()
  await user.click(screen.getByRole("checkbox", { name: "Other…" }))
  expect(screen.getByRole("textbox", { name: "Custom answer" })).toHaveValue("")
})

it("omits unanswered keys even when the ids are ordinary prototype property names", async () => {
  const user = userEvent.setup()
  const onSubmitAnswers = vi.fn()
  const optional = ["__proto__", "constructor", "toString"].map((id) => ({
    id,
    question: id,
    required: false,
  }))
  render(<ClarificationRequest questions={[questions[0], ...optional]} onSubmitAnswers={onSubmitAnswers} />)
  await user.click(screen.getByRole("radio", { name: "Redis" }))
  await user.click(screen.getByRole("button", { name: "Submit answers" }))
  const [payload] = onSubmitAnswers.mock.calls[0]!
  expect(Object.keys(payload)).toEqual(["store"])
  for (const { id } of optional) expect(payload[id]).toBeUndefined()
})

it("does not take focus from an external control when an asynchronous retry becomes available", async () => {
  const user = userEvent.setup()
  const onSubmitAnswers = vi.fn()
  function form(busy: boolean, error?: string) {
    return (
      <>
        <button type="button">Outside control</button>
        <ClarificationRequest questions={[questions[0]]} {...{ onSubmitAnswers, busy, error }} />
      </>
    )
  }
  const { rerender } = render(form(false))
  await user.click(screen.getByRole("radio", { name: "Redis" }))
  await user.click(screen.getByRole("button", { name: "Submit answers" }))
  rerender(form(true))
  const outside = screen.getByRole("button", { name: "Outside control" })
  outside.focus()
  rerender(form(false, "Try again"))
  expect(outside).toHaveFocus()
})

it("accepts spread legacy props when questions was left undefined", async () => {
  const user = userEvent.setup()
  const onAnswer = vi.fn()
  const legacy = {
    questions: undefined,
    question: "Choose a storage engine",
    options: [{ id: "db", label: "PostgreSQL" }],
    onAnswer,
  }
  render(<ClarificationRequest {...legacy} />)
  await user.click(screen.getByRole("radio", { name: "PostgreSQL" }))
  await user.click(screen.getByRole("button", { name: "Submit answer" }))
  expect(onAnswer).toHaveBeenCalledExactlyOnceWith({ optionId: "db", note: undefined })
})

it("isolates the draft from mutation by a submit handler", async () => {
  const user = userEvent.setup()
  const onSubmitAnswers = vi.fn((answers: { targets?: { optionIds: readonly string[] } }) => {
    const optionIds = answers.targets?.optionIds as string[] | undefined
    optionIds?.pop()
  })
  const props = { questions: [questions[1]], onSubmitAnswers }
  const { rerender } = render(<ClarificationRequest {...props} />)
  const production = screen.getByRole("checkbox", { name: "Production" })
  await user.click(production)
  await user.click(screen.getByRole("button", { name: "Submit answers" }))
  rerender(<ClarificationRequest {...props} error="Try again" />)
  expect(production).toBeChecked()
  expect(screen.getByRole("button", { name: "Submit answers" })).toBeEnabled()
})
