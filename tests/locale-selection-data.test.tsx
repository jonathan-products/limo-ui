import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import {
  AvatarGroup,
  BulkActionBar,
  Combobox,
  FilterBuilder,
  LimoLocaleProvider,
  MultiSelect,
  SavedViews,
  type LimoLocale,
} from "@limo-ui/react"

it("localizes selection stock affordances but preserves option values and explicit labels", () => {
  const options = [{ value: "team", label: "Caller team" }]
  const selected = vi.fn()
  const content = (locale: LimoLocale) => (
    <LimoLocaleProvider locale={locale}>
      <Combobox label="Caller combo" value="team" options={options} onValueChange={selected} />
      <MultiSelect label="Caller multi" value={["team"]} options={options} />
    </LimoLocaleProvider>
  )
  const { rerender } = render(content("en"))
  expect(screen.getAllByRole("button", { name: "Show options" })).toHaveLength(2)
  expect(screen.getByRole("button", { name: "Remove Caller team" })).toBeVisible()
  rerender(content("zh-CN"))
  expect(screen.getAllByRole("button", { name: "显示选项" })).toHaveLength(2)
  expect(screen.getByRole("button", { name: "移除 Caller team" })).toBeVisible()
  expect(screen.getByRole("combobox", { name: "Caller combo" })).toHaveValue("Caller team")
  expect(selected).not.toHaveBeenCalled()
})

it("keeps draft filter rules and saved view while localizing only built-in controls", () => {
  const onChange = vi.fn()
  const content = (locale: LimoLocale) => (
    <LimoLocaleProvider locale={locale}>
      <FilterBuilder
        legend="Caller filter"
        fields={[{ id: "project", label: "Caller project" }]}
        defaultValue={[{ field: "project", operator: "equals", value: "raw" }]}
        onValueChange={onChange}
      />
      <SavedViews
        label="Caller views"
        views={[{ id: "view", label: "Caller name" }]}
        defaultValue="view"
        onSave={vi.fn()}
      />
      <BulkActionBar count={3} actions={[]} onClear={vi.fn()} />
    </LimoLocaleProvider>
  )
  const { rerender } = render(content("en"))
  const input = screen.getByRole("textbox", { name: "Filter 1 value" })
  fireEvent.change(input, { target: { value: "user edited" } })
  rerender(content("zh-CN"))
  expect(screen.getByRole("textbox", { name: "筛选条件 1 值" })).toBe(input)
  expect(input).toHaveValue("user edited")
  expect(screen.getByRole("combobox", { name: "筛选条件 1 运算符" })).toHaveValue("equals")
  expect(screen.getByRole("combobox", { name: "Caller views" })).toHaveValue("view")
  expect(screen.getByRole("button", { name: "清除选择" })).toBeVisible()
  expect(screen.getByRole("status")).toHaveTextContent("3 项已选择")
  expect(onChange).toHaveBeenLastCalledWith([
    { field: "project", operator: "equals", value: "user edited" },
  ])
})

it("localizes the avatar group overflow accessibility without changing caller names", () => {
  render(
    <LimoLocaleProvider locale="zh-CN">
      <AvatarGroup
        avatars={[
          { name: "Ava", fallback: "A" },
          { name: "Jun", fallback: "J" },
        ]}
        max={1}
      />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("group", { name: "人员" })).toBeVisible()
  expect(screen.getByRole("img", { name: "Ava" })).toBeVisible()
  expect(screen.getByRole("img", { name: "另有 1 人：Jun" })).toBeVisible()
})
