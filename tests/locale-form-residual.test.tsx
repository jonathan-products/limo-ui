import { render, screen, fireEvent } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import {
  LimoLocaleProvider,
  SearchField,
  NumberField,
  TagInput,
  RangeSlider,
  RepeatingFields,
  ErrorSummary,
  HoldToConfirm,
  SlideToConfirm,
  Mentions,
  type LimoLocale,
} from "@limo-ui/react"

it("localizes default field actions without rewriting values, caller labels or drafts", async () => {
  const user = userEvent.setup()
  function View({ locale }: { locale: LimoLocale }) {
    return (
      <LimoLocaleProvider locale={locale}>
        <form data-testid="form">
          <SearchField aria-label="Raw query" name="query" defaultValue="search me" />
          <NumberField aria-label="Raw number" defaultValue={4} incrementLabel="Custom increment" />
          <TagInput label="Raw tags" name="tag" defaultValue={["Raw tag"]} />
          <RangeSlider defaultValue={[10, 90]} lowerLabel="Host minimum" />
        </form>
      </LimoLocaleProvider>
    )
  }
  const { rerender } = render(<View locale="en" />)
  const input = screen.getByRole("searchbox", { name: "Raw query" })
  expect(screen.getByRole("button", { name: "Clear search" })).toBeVisible()
  await user.type(screen.getByRole("textbox", { name: "Raw tags" }), "draft")
  rerender(<View locale="zh-CN" />)
  expect(screen.getByRole("searchbox", { name: "Raw query" })).toBe(input)
  expect(input).toHaveValue("search me")
  expect(screen.getByRole("button", { name: "清除搜索" })).toBeVisible()
  expect(screen.getByRole("button", { name: "Custom increment" })).toBeVisible()
  expect(screen.getByRole("button", { name: "减小数值" })).toBeVisible()
  expect(screen.getByRole("textbox", { name: "Raw tags" })).toHaveValue("draft")
  expect(screen.getByRole("button", { name: "移除 Raw tag" })).toBeVisible()
  expect(screen.getByRole("slider", { name: "Host minimum" })).toHaveValue("10")
  expect(screen.getByRole("slider", { name: "最大值" })).toHaveValue("90")
  expect(new FormData(screen.getByTestId("form") as HTMLFormElement).getAll("tag")).toEqual(["Raw tag"])
})

it("localizes repeating fields and summary stock text but preserves host errors", async () => {
  const changed = vi.fn()
  render(
    <LimoLocaleProvider locale="zh-CN">
      <RepeatingFields
        legend="Raw rows"
        items={[{ id: "row1" }]}
        createItem={() => ({ id: "row2" })}
        renderItem={() => <input aria-label="Raw row" />}
        onItemsChange={changed}
      />
      <ErrorSummary issues={[{ fieldId: "raw", message: "Host error" }]} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByText("请检查以下字段")).toBeVisible()
  expect(screen.getByText("Host error")).toBeVisible()
  await userEvent.click(screen.getByRole("button", { name: "添加项目" }))
  expect(changed).toHaveBeenCalledWith([{ id: "row1" }, { id: "row2" }])
  expect(screen.getByRole("button", { name: "移除项目 1" })).toBeVisible()
})

it("localizes confirmation while preserving host title, caller action and mention tokens", async () => {
  const user = userEvent.setup()
  const confirm = vi.fn()
  const mention = vi.fn()
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <HoldToConfirm confirmTitle="Host confirm" onConfirm={confirm}>
        Hold
      </HoldToConfirm>
      <SlideToConfirm confirmTitle="Slide host" onConfirm={confirm}>
        Slide
      </SlideToConfirm>
      <Mentions
        aria-label="Mention input"
        options={[{ label: "Avery", value: "avery" }]}
        onMentionSelect={mention}
      />
    </LimoLocaleProvider>,
  )
  screen.getByRole("button", { name: "Hold" }).focus()
  await user.keyboard("{Enter}")
  expect(await screen.findByRole("dialog", { name: "Host confirm" })).toBeVisible()
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <HoldToConfirm confirmTitle="Host confirm" onConfirm={confirm}>
        Hold
      </HoldToConfirm>
      <SlideToConfirm confirmTitle="Slide host" onConfirm={confirm}>
        Slide
      </SlideToConfirm>
      <Mentions
        aria-label="Mention input"
        options={[{ label: "Avery", value: "avery" }]}
        onMentionSelect={mention}
      />
    </LimoLocaleProvider>,
  )
  await user.click(screen.getByRole("button", { name: "确认" }))
  expect(confirm).toHaveBeenCalledTimes(1)
  const input = screen.getByRole("textbox", { name: "Mention input" })
  await user.click(input)
  await user.type(input, "@av")
  fireEvent.select(input)
  expect(await screen.findByRole("listbox", { name: "提及建议" })).toBeVisible()
  await user.keyboard("{ArrowDown}{Enter}")
  expect(mention).toHaveBeenCalledWith({ label: "Avery", value: "avery" })
})
