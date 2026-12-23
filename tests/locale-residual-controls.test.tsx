import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import userEvent from "@testing-library/user-event"
import { enUS } from "react-day-picker/locale"
import { DatePicker, LimoLocaleProvider, Pagination, Spinner, type LimoLocale } from "@limo-ui/react"

it("localizes pagination defaults while retaining the page selection and caller overrides", () => {
  const change = vi.fn()
  const pages = (locale: LimoLocale, custom = false) => (
    <LimoLocaleProvider locale={locale}>
      <Pagination
        pageCount={3}
        onPageChange={change}
        {...(custom
          ? {
              "aria-label": "Host navigation",
              previousLabel: "Host previous",
              getPageLabel: (page: number) => `Host ${page}`,
            }
          : {})}
      />
    </LimoLocaleProvider>
  )
  const view = render(pages("en"))
  fireEvent.click(screen.getByRole("button", { name: "Page 2" }))
  expect(change).toHaveBeenCalledExactlyOnceWith(2)
  view.rerender(pages("zh-CN"))
  expect(screen.getByRole("navigation", { name: "分页" })).toBeVisible()
  expect(screen.getByRole("button", { name: "第 2 页" })).toHaveAttribute("aria-current", "page")
  fireEvent.click(screen.getByRole("button", { name: "下一页" }))
  expect(change).toHaveBeenLastCalledWith(3)
  view.rerender(pages("zh-CN", true))
  expect(screen.getByRole("navigation", { name: "Host navigation" })).toBeVisible()
  expect(screen.getByRole("button", { name: "Host previous" })).toBeVisible()
  expect(screen.getByRole("button", { name: "Host 3" })).toHaveAttribute("aria-current", "page")
})

it("keeps the spinner element stable and preserves caller accessible names", () => {
  const view = render(
    <LimoLocaleProvider locale="en">
      <Spinner />
    </LimoLocaleProvider>,
  )
  const spinner = screen.getByRole("status", { name: "Loading" })
  view.rerender(
    <LimoLocaleProvider locale="zh-CN">
      <Spinner />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("status", { name: "加载中" })).toBe(spinner)
  view.rerender(
    <LimoLocaleProvider locale="zh-CN">
      <Spinner aria-label="Host loading" />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("status", { name: "Host loading" })).toBe(spinner)
})

it("keeps DatePicker's ISO form value and open selection while localizing date and clear controls", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  const start = new Date(2026, 2, 12)
  const picker = (locale: LimoLocale, custom = false) => (
    <LimoLocaleProvider locale={locale}>
      <form aria-label="Host form">
        <DatePicker
          label="Start"
          name="start"
          defaultValue={start}
          onValueChange={change}
          {...(custom ? { placeholder: "Host placeholder", clearLabel: "Host clear" } : {})}
        />
      </form>
    </LimoLocaleProvider>
  )
  const view = render(picker("en"))
  const form = screen.getByRole("form", { name: "Host form" }) as HTMLFormElement
  expect(new FormData(form).get("start")).toBe("2026-03-12")
  await user.click(screen.getByRole("button", { name: /Start,/ }))
  expect(await screen.findByRole("button", { name: "Clear selection" })).toBeVisible()
  view.rerender(picker("zh-CN"))
  expect(new FormData(form).get("start")).toBe("2026-03-12")
  const format = new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium" })
  expect(screen.getByRole("button", { name: "Start，" + format.format(start) })).toBeVisible()
  expect(screen.getByRole("button", { name: "清除选择" })).toBeVisible()
  view.rerender(picker("zh-CN", true))
  await user.click(screen.getByRole("button", { name: "Host clear" }))
  expect(change).toHaveBeenCalledExactlyOnceWith(undefined)
  expect(new FormData(form).get("start")).toBe("")
  expect(screen.getByRole("button", { name: "Start，Host placeholder" })).toBeVisible()
})

it("keeps caller-supplied date formatting locale inside a Chinese provider", () => {
  const start = new Date(2026, 2, 12)
  render(
    <LimoLocaleProvider locale="zh-CN">
      <DatePicker label="Start" locale={enUS} defaultValue={start} />
    </LimoLocaleProvider>,
  )
  const format = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" })
  expect(screen.getByRole("button", { name: "Start，" + format.format(start) })).toBeVisible()
})
