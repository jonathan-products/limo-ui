import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it } from "vitest"
import { LimoLocaleProvider, type LimoLocale } from "@limo-ui/react"
import Tags from "../site/examples/TagInput"

it("changes fixture tag display language but preserves canonical FormData and authored text", async () => {
  const content = (locale: LimoLocale) => (
    <LimoLocaleProvider locale={locale}>
      <form data-testid="topics">
        <Tags />
      </form>
    </LimoLocaleProvider>
  )
  const formValues = () => new FormData(screen.getByTestId("topics") as HTMLFormElement).getAll("topic")
  const view = render(content("en"))
  expect(formValues()).toEqual(["Design", "Research"])
  view.rerender(content("zh-CN"))
  expect(screen.getByText("设计")).toBeVisible()
  expect(formValues()).toEqual(["Design", "Research"])
  const user = userEvent.setup()
  const field = screen.getByRole("textbox")
  await user.type(field, "自定义内容{enter}")
  expect(formValues()).toEqual(["Design", "Research", "自定义内容"])
  fireEvent.change(field, { target: { value: "Design" } })
  fireEvent.keyDown(field, { key: "Enter" })
  expect(formValues()).toEqual(["Design", "Research", "自定义内容"])
  await user.click(screen.getByRole("button", { name: "移除 设计" }))
  expect(formValues()).toEqual(["Research", "自定义内容"])
  view.rerender(content("en"))
  expect(screen.getByText("自定义内容")).toBeVisible()
  expect(formValues()).toEqual(["Research", "自定义内容"])
})
