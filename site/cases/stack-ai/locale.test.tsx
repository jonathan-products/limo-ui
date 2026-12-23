import { render, screen, fireEvent } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { StackAICase } from "./StackAICase"
import { stackMessages, translatedGraph, translatedStep, stackText } from "./locale"
import { advance, begin, initial, newStep } from "./workflow"

describe("Stack AI localization", () => {
  it("keeps all static labels nonempty and matched by English keys", () => {
    expect(Object.keys(stackMessages["zh-CN"])).toEqual(Object.keys(stackMessages.en))
    expect(Object.values(stackMessages["zh-CN"]).every((text) => text.trim())).toBe(true)
  })

  it("translates untouched fixtures and generated node names without rewriting authored content", () => {
    const graph = translatedGraph(initial, "zh-CN")
    expect(graph.nodes[0].label).toBe("客户反馈")
    expect(graph.nodes[0].text).toContain("团队希望")
    expect(graph.nodes[2].text).toContain("{{input}}")
    expect(graph.edges).toBe(initial.edges)
    expect(initial.nodes[0].label).toBe("Customer notes")
    expect(translatedStep({ ...initial.nodes[0], labelEdited: true, textEdited: true }, "zh-CN")).toEqual({
      ...initial.nodes[0],
      labelEdited: true,
      textEdited: true,
    })
    expect(translatedStep(newStep(initial, "input", 6), "zh-CN").label).toBe("文本输入 6")
  })

  it("runs on localized fixture data while preserving output semantics", () => {
    let run = begin(translatedGraph(initial, "zh-CN"))
    while (run.index < run.order.length && !run.error) run = advance(run)
    expect(run.error).toBeUndefined()
    expect(run.outputs.brief).toContain("团队希望使用共享收件箱。")
    expect(run.outputs.brief).not.toContain("他们难以追踪")
    expect(run.outputs.actions).toContain("☐ 团队希望")
    expect(stackText("zh-CN", "The local simulation timed out. Retry to resume here.")).toBe(
      "本地模拟超时。重试以从此处继续。",
    )
  })

  it("keeps edited data and selected node while locale prop changes", () => {
    const screenView = render(<StackAICase locale="en" />)
    const name = screen.getByLabelText("Node name")
    fireEvent.change(name, { target: { value: "My authored label" } })
    screenView.rerender(<StackAICase locale="zh-CN" />)
    expect(screen.getByLabelText("节点名称")).toBe(name)
    expect(name).toHaveValue("My authored label")
    expect(screen.getByLabelText("提示词")).toHaveValue("本周主要发现：\n{{input}}")
    expect(screen.getByRole("button", { name: "客户反馈", exact: true })).toBeVisible()
  })
})
