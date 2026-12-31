import { fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import userEvent from "@testing-library/user-event"
import { App } from "../site/App"
import { projects, featuredCopy } from "../site/cases/projects"
import { groups, roadmap, directoryCopy } from "../site/cases/roadmap"

afterEach(() => {
  localStorage.removeItem("limo-site-language")
  history.replaceState(null, "", "/")
  document.documentElement.lang = "en"
})

it("keeps both case dictionaries and every workflow description complete", () => {
  for (const copy of [featuredCopy, directoryCopy]) {
    expect(Object.keys(copy["zh-CN"]).sort()).toEqual(Object.keys(copy.en).sort())
    for (const value of Object.values(copy["zh-CN"])) expect(value).toMatch(/\p{Script=Han}/u)
  }
  for (const item of [...projects, ...roadmap.flatMap((section) => section.items)]) {
    expect(item.summaryZh).toMatch(/\p{Script=Han}/u)
    expect(item.summary).toBeTruthy()
  }
  for (const item of projects) expect(item.categoryZh).toMatch(/\p{Script=Han}/u)
  for (const group of groups) expect(group.titleZh).toMatch(/\p{Script=Han}/u)
})

function switchLanguage(next: "en" | "zh-CN") {
  const name = next === "zh-CN" ? "Website language" : "网站语言"
  fireEvent.change(screen.getByRole("combobox", { name }), {
    target: { value: next },
  })
  expect(document.documentElement.lang).toBe(next)
  expect(localStorage.getItem("limo-site-language")).toBe(next)
  expect(new URLSearchParams(location.search).get("lang")).toBe(next)
}

it("localizes featured scenarios in place without replacing the focused project", () => {
  vi.spyOn(window, "fetch").mockResolvedValue(new Response(null, { status: 404 }))
  history.replaceState(null, "", "/?lang=en#/")
  render(<App />)
  const link = screen.getByRole("link", { name: "Linear" })
  link.focus()
  switchLanguage("zh-CN")
  const area = within(screen.getByRole("region", { name: "精选案例" }))
  expect(area.getByRole("link", { name: "Linear" })).toBe(link)
  expect(area.getByRole("link", { name: "潮汐" })).toHaveAttribute("href", "#/cases/tide")
  expect(link).toHaveFocus()
  expect(link.closest("article")).toHaveTextContent("问题跟踪")
  expect(link.closest("article")).toHaveTextContent(projects[0].summaryZh)
  expect(area.getByRole("link", { name: /查看全部案例/ })).toHaveAttribute("href", "#/cases")
})

it("keeps group, query, results and native focus while switching case languages", async () => {
  vi.spyOn(window, "fetch").mockResolvedValue(new Response(null, { status: 404 }))
  history.replaceState(null, "", "/?lang=en#/cases")
  const user = userEvent.setup()
  render(<App />)
  await user.selectOptions(await screen.findByRole("combobox", { name: "Filter by group" }), "engineering")
  const input = screen.getByRole("searchbox", { name: "Search cases" })
  await user.type(input, "补丁")
  switchLanguage("zh-CN")
  expect(screen.getByRole("searchbox", { name: "搜索案例" })).toBe(input)
  expect(input).toHaveFocus()
  expect(input).toHaveValue("补丁")
  expect(screen.getByRole("combobox", { name: "按类别筛选" })).toHaveValue("engineering")
  const card = screen.getByRole("link", { name: "Codex" })
  expect(card).toHaveAttribute("href", "#/cases/codex")
  expect(screen.getByRole("button", { name: "智能体与工程" })).toBeVisible()
  await user.click(screen.getByRole("button", { name: "清空搜索" }))
  expect(screen.getByRole("link", { name: "Sentry" })).toHaveAttribute("href", "#/cases/sentry")
  expect(screen.queryByRole("heading", { name: "案例路线图" })).toBeNull()
  const filter = screen.getByRole("combobox", { name: "按类别筛选" })
  await user.selectOptions(filter, "data")
  expect(screen.getByRole("link", { name: "Notion" })).toHaveAttribute("href", "#/cases/notion")
  expect(screen.getByRole("link", { name: "Slack" })).toHaveAttribute("href", "#/cases/slack")
  expect(screen.queryByRole("heading", { name: "案例路线图" })).toBeNull()
  await user.selectOptions(filter, "creation")
  expect(screen.getByRole("link", { name: "Calendly" })).toHaveAttribute("href", "#/cases/calendly")
  expect(screen.getByRole("link", { name: "潮汐" })).toHaveAttribute("href", "#/cases/tide")
  for (const name of ["Figma", "Gamma", "ElevenLabs", "Granola", "Raycast"]) {
    expect(screen.getByRole("link", { name })).toHaveAttribute("href", "#/cases/" + name.toLowerCase())
  }
  expect(screen.queryByRole("heading", { name: "案例路线图" })).toBeNull()
  expect(screen.queryByText(/待推出/)).toBeNull()
  await user.selectOptions(filter, "engineering")
  await user.type(input, "Calendly")
  expect(screen.getByText("没有匹配的案例")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "重置筛选" }))
  expect(input).toHaveFocus()
  switchLanguage("en")
  expect(screen.getByRole("combobox", { name: "Filter by group" })).toHaveValue("")
  expect(screen.getByRole("link", { name: "Codex" })).toHaveAttribute("href", "#/cases/codex")
})

it.each([
  ["multica", "Search issues", "搜索任务"],
  ["orca", "Ask agent", "询问智能体"],
  ["langfuse", "Search traces", "搜索追踪"],
  ["sentry", "Search issues", "搜索问题"],
])("keeps the %s input and focus across locale changes on a direct route", async (id, en, zh) => {
  history.replaceState(null, "", "/?lang=en#/cases/" + id)
  render(<App />)
  const input = await screen.findByLabelText(en)
  await userEvent.setup().type(input, "TD")
  switchLanguage("zh-CN")
  expect(screen.getByLabelText(zh)).toBe(input)
  expect(input).toHaveFocus()
  expect(input).toHaveValue("TD")
  switchLanguage("en")
  expect(screen.getByLabelText(en)).toBe(input)
  expect(input).toHaveValue("TD")
})

it("finds Tide by its Chinese title and keeps the matching component visible across locales", async () => {
  history.replaceState(null, "", "/?lang=en#/cases")
  render(<App />)
  const input = await screen.findByRole("searchbox", { name: "Search cases" })
  await userEvent.setup().type(input, "潮汐 pixel-reveal")
  const link = screen.getByRole("link", { name: "Tide" })
  expect(link).toHaveAttribute("href", "#/cases/tide")
  const card = within(link.closest("article")!)
  expect(card.getByRole("link", { name: "Pixel Reveal" })).toHaveAttribute(
    "href",
    "#/components/PixelReveal",
  )
  expect(card.getByText("Motion poster")).toBeVisible()
  switchLanguage("zh-CN")
  expect(input).toHaveFocus()
  expect(card.getByText("动态海报")).toBeVisible()
  expect(link).toHaveAccessibleName("潮汐")
  expect(link).toHaveAccessibleDescription(/浪高/)
  expect(screen.getByText("1 个可体验")).toBeVisible()
})
