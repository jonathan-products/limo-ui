import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import {
  Breadcrumbs,
  Cascader,
  EmojiPicker,
  FilterChips,
  FloatingTableOfContents,
  Rating,
  SeatMap,
  SkipLink,
  TreeSelect,
  TransferList,
  LimoLocaleProvider,
  type LimoLocale,
} from "@limo-ui/react"

it("localizes built-in navigation labels and preserves caller labels and link targets", () => {
  function View({ locale }: { locale: LimoLocale }) {
    return (
      <LimoLocaleProvider locale={locale}>
        <Breadcrumbs items={[{ label: "Raw", href: "/raw" }, { label: "Current" }]} />
        <SkipLink targetId="content" />
        <main id="content" tabIndex={-1}>
          Raw body
        </main>
        <FloatingTableOfContents items={[{ id: "content", label: "Raw section" }]} />
        <Breadcrumbs label="Custom navigation" items={[{ label: "Raw" }]} />
      </LimoLocaleProvider>
    )
  }
  const { rerender } = render(<View locale="en" />)
  const skip = screen.getByRole("link", { name: "Skip to content" })
  rerender(<View locale="zh-CN" />)
  expect(screen.getByRole("link", { name: "跳至内容" })).toBe(skip)
  expect(skip).toHaveAttribute("href", "#content")
  expect(screen.getByRole("navigation", { name: "面包屑导航" })).toBeVisible()
  expect(screen.getByRole("link", { name: "Raw" })).toHaveAttribute("href", "/raw")
  expect(screen.getByRole("navigation", { name: "本页内容" })).toBeVisible()
  expect(screen.getByRole("navigation", { name: "Custom navigation" })).toBeVisible()
})

it("retains a browsed cascader path and commits stable values after locale switching", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  function View({ locale }: { locale: LimoLocale }) {
    return (
      <LimoLocaleProvider locale={locale}>
        <Cascader
          label="Host label"
          options={[
            { value: "north", label: "Raw north", children: [{ value: "city", label: "Raw city" }] },
          ]}
          onValueChange={change}
        />
      </LimoLocaleProvider>
    )
  }
  const { rerender } = render(<View locale="en" />)
  await user.click(screen.getByRole("button", { name: "Host label: Choose a path" }))
  await user.click(screen.getByRole("button", { name: "Raw north" }))
  expect(change).not.toHaveBeenCalled()
  rerender(<View locale="zh-CN" />)
  const picker = screen.getByRole("dialog", { name: "Host label" })
  expect(within(picker).getByRole("button", { name: "返回 Host label" })).toBeVisible()
  expect(within(picker).getByRole("button", { name: "取消" })).toBeVisible()
  await user.click(within(picker).getByRole("button", { name: "Raw city" }))
  expect(change).toHaveBeenCalledExactlyOnceWith(["north", "city"])
  expect(screen.getByRole("button", { name: "Host label：Raw north / Raw city" })).toBeVisible()
})

it("keeps emoji search and caller payload intact across language switches", async () => {
  const user = userEvent.setup()
  const select = vi.fn()
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <EmojiPicker onSelect={select} />
    </LimoLocaleProvider>,
  )
  await user.click(screen.getByRole("button", { name: "Choose emoji" }))
  await user.type(screen.getByRole("searchbox", { name: "Search emoji" }), "party")
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <EmojiPicker onSelect={select} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("searchbox", { name: "搜索表情" })).toHaveValue("party")
  await user.click(screen.getByRole("button", { name: "庆祝礼花" }))
  expect(select).toHaveBeenCalledExactlyOnceWith({ glyph: "🎉", label: "Party popper" })
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <EmojiPicker
        label="Custom picker"
        emoji={[{ glyph: "👍", label: "Custom choice" }]}
        onSelect={select}
      />
    </LimoLocaleProvider>,
  )
  await user.click(screen.getByRole("button", { name: "Custom picker" }))
  expect(screen.getByRole("button", { name: "Custom choice" })).toBeVisible()
})

it("keeps rating and seat selection while localizing their accessible descriptions", () => {
  const change = vi.fn()
  const remove = vi.fn()
  function View({ locale }: { locale: LimoLocale }) {
    return (
      <LimoLocaleProvider locale={locale}>
        <Rating label="Quality" max={3} defaultValue={1} />
        <SeatMap
          label="Seats"
          rows={[
            {
              id: "a",
              label: locale === "zh-CN" ? "甲排" : "Row A",
              seats: [
                { id: "a1", label: "A1" },
                { id: "a2", label: "A2", status: "reserved" },
              ],
            },
          ]}
          onValueChange={change}
        />
        <FilterChips label="Filters" filters={[{ id: "raw", label: "Raw filter" }]} onRemove={remove} />
      </LimoLocaleProvider>
    )
  }
  const { rerender } = render(<View locale="en" />)
  fireEvent.click(screen.getByRole("radio", { name: "2 of 3" }))
  const seat = screen.getByRole("button", { name: "A1" })
  fireEvent.click(seat)
  rerender(<View locale="zh-CN" />)
  expect(screen.getByRole("radio", { name: "2 分（满分 3 分）" })).toBeChecked()
  expect(screen.getByRole("button", { name: "A1" })).toBe(seat)
  expect(seat).toHaveAttribute("aria-pressed", "true")
  expect(screen.getByRole("button", { name: "A2，已预订" })).toBeDisabled()
  expect(screen.getByText("已选 1 个")).toBeVisible()
  expect(change).toHaveBeenCalledWith(["a1"])
  fireEvent.click(screen.getByRole("button", { name: "移除 Raw filter" }))
  expect(remove).toHaveBeenCalledWith("raw")
})

it("localizes tree selection defaults while keeping an open query and stable node identity", async () => {
  const user = userEvent.setup()
  const select = vi.fn()
  function View({ locale }: { locale: LimoLocale }) {
    return (
      <LimoLocaleProvider locale={locale}>
        <TreeSelect label="Host tree" items={[{ id: "one", label: "Raw item" }]} onValueChange={select} />
      </LimoLocaleProvider>
    )
  }
  const { rerender } = render(<View locale="en" />)
  await user.click(screen.getByRole("button", { name: "Host tree Choose an item" }))
  await user.type(screen.getByRole("searchbox", { name: "Search items" }), "Raw")
  rerender(<View locale="zh-CN" />)
  expect(screen.getByRole("searchbox", { name: "搜索项目" })).toHaveValue("Raw")
  await user.click(screen.getByRole("treeitem", { name: "Raw item" }))
  expect(select).toHaveBeenCalledWith("one")
})

it("keeps transfer selection, queries and explicit labels while localizing defaults", async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  function View({ locale }: { locale: LimoLocale }) {
    return (
      <LimoLocaleProvider locale={locale}>
        <TransferList
          label="Host list"
          options={[{ value: "raw", label: "Raw option" }]}
          messages={{ included: "Custom included" }}
          onValueChange={change}
        />
      </LimoLocaleProvider>
    )
  }
  const { rerender } = render(<View locale="en" />)
  await user.type(screen.getByRole("searchbox", { name: "Search available" }), "Raw")
  await user.click(screen.getByRole("checkbox", { name: "Raw option" }))
  rerender(<View locale="zh-CN" />)
  expect(screen.getByRole("searchbox", { name: "搜索可用项" })).toHaveValue("Raw")
  expect(screen.getByRole("checkbox", { name: "Raw option" })).toBeChecked()
  await user.click(screen.getByRole("button", { name: "添加选中项" }))
  expect(change).toHaveBeenCalledWith(["raw"])
  expect(
    within(screen.getByRole("group", { name: "Custom included" })).getByRole("checkbox", {
      name: "Raw option",
    }),
  ).toBeVisible()
})
