import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { LanguageControl, LocaleProvider } from "../../i18n"
import { CodexCase } from "./CodexCase"
import { eventCopy, messages, issueCopy } from "./copy"
import { createJob, issues, transition } from "./model"

afterEach(() => {
  vi.useRealTimers()
  localStorage.clear()
  history.replaceState(null, "", "/")
})

describe("Codex case localization", () => {
  it("keeps translated fixture identifiers and code stable across the same job", () => {
    const issue = issues[1]
    const job = createJob(issue, true)
    const approved = transition(issue, job, "approve")
    const failed = transition(issue, approved, "tick")
    expect(eventCopy(failed.history.at(-1)!, issue, "zh-CN").detail).toContain("优惠券测试数据")
    expect(eventCopy(approved.history.at(-1)!, issue, "zh-CN").detail).toContain("修订版本 1")
    expect(eventCopy(approved.history.at(-1)!, issue, "en")).toBe(approved.history.at(-1))
    expect(approved.tree[issue.files[0].path]).toBe(issue.files[0].after)
    expect(Object.keys(messages["zh-CN"]).sort()).toEqual(Object.keys(messages.en).sort())
  })

  it("localizes all built-in issue descriptions and reachable history messages", () => {
    for (const issue of issues) {
      const display = issueCopy(issue, "zh-CN")
      expect(display.title).not.toBe(issue.title)
      expect(display.context).not.toBe(issue.context)
      expect(display.expected).not.toBe(issue.expected)
      expect(display.files).toBe(issue.files)
      const ready = createJob(issue, true)
      const rejected = transition(issue, ready, "reject")
      const revision = ["revise", "tick", "tick", "tick"].reduce(
        (state, command) => transition(issue, state, command as "revise" | "tick"),
        rejected,
      )
      const recheck = ["revise", "tick", "tick", "tick"].reduce(
        (state, command) => transition(issue, state, command as "revise" | "tick"),
        transition(issue, revision, "reject"),
      )
      const applied = transition(issue, recheck, "approve")
      const checked = transition(issue, applied, "tick")
      const retried = transition(issue, transition(issue, checked, "retry"), "tick")
      for (const event of retried.history) {
        const translated = eventCopy(event, issue, "zh-CN")
        expect(translated.name).not.toBe(event.name)
        expect(translated.status).toBe(event.status)
        expect(translated.durationMs).toBe(event.durationMs)
        if (event.name !== "Read files") expect(translated.detail).not.toBe(event.detail)
        else expect(translated.detail).toBe(event.detail)
      }
      const mismatch = transition(
        issue,
        { ...applied, tree: { ...applied.tree, [issue.files[0].path]: "" } },
        "tick",
      )
      expect(eventCopy(mismatch.history.at(-1)!, issue, "zh-CN").detail).toContain("与批准的补丁不一致")
    }
  })

  it("keeps an in-progress review intact when switching locales", () => {
    vi.useFakeTimers()
    history.replaceState(null, "", "/?lang=zh-CN#/cases/codex")
    render(
      <LocaleProvider>
        <LanguageControl />
        <CodexCase />
      </LocaleProvider>,
    )
    expect(screen.getByRole("button", { name: "审查并应用" })).toBeVisible()
    fireEvent.click(screen.getByRole("button", { name: /去掉优惠码的首尾空格/ }))
    fireEvent.click(screen.getByRole("button", { name: "启动智能体" }))
    act(() => vi.advanceTimersByTime(1250))
    fireEvent.click(screen.getByRole("button", { name: "暂停" }))
    fireEvent.change(screen.getByRole("combobox", { name: "网站语言" }), { target: { value: "en" } })
    expect(screen.getByRole("button", { name: "Resume" })).toBeVisible()
    fireEvent.change(screen.getByRole("combobox", { name: "Website language" }), {
      target: { value: "zh-CN" },
    })
    expect(screen.getByRole("button", { name: "继续" })).toBeVisible()
    fireEvent.click(screen.getByRole("button", { name: "继续" }))
    for (let i = 0; i < 2; i++) act(() => vi.advanceTimersByTime(1300))
    fireEvent.click(screen.getByRole("button", { name: "审查并应用" }))
    const dialog = screen.getByRole("dialog")
    expect(within(dialog).getByText(/批准后会更新此模拟工作树/)).toBeVisible()
  })
})
