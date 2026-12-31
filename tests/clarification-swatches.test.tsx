import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { ClarificationRequest, LimoLocaleProvider } from "@limo-ui/react"

const options = [
  { id: "ink", label: "Ink", image: "./ink.jpg" },
  { id: "light", label: "Light", image: "./light.jpg" },
  { id: "film", label: "Film", image: "./film.jpg", disabled: true },
]

it("submits the ID of a labeled radio selected through its decorative image", async () => {
  const user = userEvent.setup()
  const onAnswer = vi.fn()
  const props = { options, onAnswer, question: "Choose a texture" }
  const { rerender } = render(<ClarificationRequest {...props} />)
  const submit = screen.getByRole("button", { name: "Submit answer" })
  const light = screen.getByRole("radio", { name: "Light" })
  const images = screen.getAllByAltText("")
  expect(images[1]).toHaveAttribute("src", options[1].image)
  await user.click(images[2])
  expect(submit).toBeDisabled()
  await user.click(images[1])
  expect(light).toBeChecked()
  expect(light).toHaveFocus()
  expect(onAnswer).not.toHaveBeenCalled()
  rerender(<ClarificationRequest {...props} busy />)
  expect(light).toBeDisabled()
  rerender(<ClarificationRequest {...props} />)
  await user.click(submit)
  expect(onAnswer).toHaveBeenCalledExactlyOnceWith({ optionId: "light", note: undefined })
})

it("restores a previous choice once and keeps the current answer and focus through translation", async () => {
  const user = userEvent.setup()
  const onAnswer = vi.fn()
  const props = { options, onAnswer, question: "Choose a texture", defaultOptionId: "light" }
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <ClarificationRequest {...props} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("radio", { name: "Light" })).toBeChecked()
  await user.tab()
  await user.keyboard("{ArrowLeft}")
  const ink = screen.getByRole("radio", { name: "Ink" })
  expect(ink).toBeChecked()
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <ClarificationRequest
        {...props}
        displayQuestion="选择材质"
        options={options.map((item, i) => ({ ...item, label: ["水墨", "流光", "胶片"][i] }))}
      />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("form", { name: "选择材质" })).toBeVisible()
  expect(screen.getByRole("radio", { name: "水墨" })).toBe(ink)
  expect(ink).toHaveFocus()
  expect(ink).toBeChecked()
  await user.click(screen.getByRole("button", { name: "提交回答" }))
  expect(onAnswer).toHaveBeenCalledExactlyOnceWith({ optionId: "ink", note: undefined })
})

it("leaves an unavailable default unselected and preserves text-only questions", () => {
  const props = { options, question: "Choose a texture", onAnswer: vi.fn() }
  const { rerender } = render(<ClarificationRequest {...props} defaultOptionId="film" />)
  expect(screen.getByRole("radio", { name: "Film" })).not.toBeChecked()
  expect(screen.getByRole("button", { name: "Submit answer" })).toBeDisabled()
  rerender(<ClarificationRequest {...props} question="Continue?" options={[{ id: "yes", label: "Yes" }]} />)
  expect(screen.queryByAltText("")).toBeNull()
  expect(screen.getByRole("radio", { name: "Yes" })).not.toBeChecked()
  expect(screen.getByRole("group")).not.toHaveClass("limo-clarification-swatches")
})
