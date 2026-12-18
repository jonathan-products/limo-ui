import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import {
  ContextPicker,
  ModelPicker,
  PromptLibrary,
  PromptSuggestions,
  PromptVariables,
  ToolSelector,
} from "../src/ai/prompts.js"

describe("Prompts and models", () => {
  it("selects an available model with the keyboard", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <ModelPicker
        models={[
          { id: "swift", label: "Swift", provider: "Limo" },
          { id: "locked", label: "Locked model", disabled: true },
          { id: "deep", label: "Deep" },
        ]}
        defaultValue="swift"
        onValueChange={change}
      />,
    )
    const picker = screen.getByRole("combobox", { name: "Model" })
    await user.tab()
    await user.keyboard("{Enter}")
    await screen.findByRole("option", { name: "Deep" })
    await user.keyboard("{End}{Enter}")
    expect(change).toHaveBeenCalledExactlyOnceWith("deep")
    expect(picker).toHaveTextContent("Deep")
  })

  it("passes a suggested prompt and respects unavailable suggestions", async () => {
    const select = vi.fn()
    render(
      <PromptSuggestions
        suggestions={[
          { id: "brief", label: "Write a brief", prompt: "Write a short project brief." },
          { id: "review", label: "Review a brief", prompt: "Review this brief.", disabled: true },
        ]}
        onSelect={select}
      />,
    )
    await userEvent.click(screen.getByRole("button", { name: "Review a brief" }))
    expect(select).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole("button", { name: "Write a brief" }))
    expect(select).toHaveBeenCalledWith("Write a short project brief.", "brief")
  })

  it("filters the library and uses the selected saved prompt", async () => {
    const user = userEvent.setup()
    const use = vi.fn()
    render(
      <PromptLibrary
        prompts={[
          { id: "brief", title: "Design brief", prompt: "Summarize the project." },
          { id: "agenda", title: "Monthly agenda", prompt: "Prepare agenda topics.", category: "Planning" },
        ]}
        onUse={use}
      />,
    )
    await user.type(screen.getByRole("searchbox", { name: "Search prompts" }), "planning")
    expect(screen.queryByRole("button", { name: "Design brief" })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Monthly agenda" }))
    expect(screen.getByText("Prepare agenda topics.")).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Use prompt" }))
    expect(use).toHaveBeenCalledWith("Prepare agenda topics.", "agenda")
  })

  it("uses one input per repeated placeholder and supplies a live text preview", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <PromptVariables
        template="Use {{format}} for {{audience}}. Keep the {{format}}."
        onChange={change}
      />,
    )
    expect(screen.getAllByRole("textbox")).toHaveLength(2)
    await user.type(screen.getByRole("textbox", { name: "format" }), "bullets")
    expect(screen.getByText("Use bullets for {{audience}}. Keep the bullets.")).toBeVisible()
    expect(change).toHaveBeenLastCalledWith(
      { format: "bullets" },
      "Use bullets for {{audience}}. Keep the bullets.",
    )
  })

  it("delegates context and tool selection without activating restricted options", async () => {
    const user = userEvent.setup()
    const sources = vi.fn()
    const tools = vi.fn()
    render(
      <>
        <ContextPicker
          options={[{ id: "docs", label: "Project docs", detail: "12 documents" }]}
          value={[]}
          onValueChange={sources}
        />
        <ToolSelector
          tools={[
            { id: "read", label: "Read document" },
            { id: "send", label: "Send messages", disabled: true, detail: "Requires access" },
          ]}
          value={["read"]}
          onValueChange={tools}
        />
      </>,
    )
    expect(screen.getByRole("checkbox", { name: "Project docs" })).toHaveAccessibleDescription(
      "12 documents",
    )
    await user.click(screen.getByRole("checkbox", { name: "Project docs" }))
    expect(sources).toHaveBeenCalledExactlyOnceWith(["docs"])
    expect(screen.getByRole("checkbox", { name: "Read document" })).toBeChecked()
    await user.click(screen.getByRole("checkbox", { name: "Send messages" }))
    expect(tools).not.toHaveBeenCalled()
  })
})
