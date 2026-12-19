import { render, screen, within } from "@testing-library/react"
import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { ContrastPreview } from "@limo-ui/react"

describe("ContrastPreview", () => {
  it("compares the complete pair and updates the same announced result when the pair reverses", () => {
    const { rerender } = render(<ContrastPreview foreground="#000" background="#FFF" />)
    const region = screen.getByRole("region", { name: "Text contrast" })
    const result = within(region).getByRole("status")
    expect(result).toHaveTextContent("21.00:1")
    expect(result).toHaveTextContent("Foreground #000000 on background #ffffff")
    expect(within(result).getAllByText("Pass")).toHaveLength(2)

    rerender(<ContrastPreview foreground="#fff" background="#000" />)
    expect(within(region).getByRole("status")).toBe(result)
    expect(result).toHaveTextContent("21.00:1")
    expect(result).toHaveTextContent("Foreground #ffffff on background #000000")

    rerender(<ContrastPreview foreground="#fff" background="#fff" />)
    expect(result).toHaveTextContent("1.00:1")
    expect(within(result).getAllByText("Fail")).toHaveLength(2)
  })

  it.each([
    ["#767676", "4.54:1", "Pass", "Pass"],
    ["#6363f8", "4.49:1", "Fail", "Pass"],
    ["#8b8bec", "2.99:1", "Fail", "Fail"],
    ["#8b8beb", "3.00:1", "Fail", "Pass"],
  ])("shows %s against white with independent thresholds", (foreground, ratio, normal, large) => {
    render(<ContrastPreview foreground={foreground} background="#fff" />)
    const result = screen.getByRole("status")
    expect(result).toHaveTextContent(ratio)
    expect(within(result).getByText("AA normal text").closest("div")).toHaveTextContent(normal)
    expect(within(result).getByText("AA large text").closest("div")).toHaveTextContent(large)
  })

  it.each(["#1234", "#12345678", "transparent", "var(--color)", null])(
    "shows an unavailable result whenever a color is missing or outside opaque hex: %s",
    (input) => {
      const { rerender } = render(<ContrastPreview foreground={input} background="#fff" />)
      const result = screen.getByRole("status")
      expect(result).toHaveTextContent("Use two opaque hex colors.")
      expect(within(result).getAllByText("—")).toHaveLength(3)
      expect(result).not.toHaveTextContent(/Pass|Fail/)
      rerender(<ContrastPreview foreground="#fff" background={input} />)
      expect(result).toHaveTextContent("Use two opaque hex colors.")
      expect(within(result).getAllByText("—")).toHaveLength(3)
      expect(result).not.toHaveTextContent(/Pass|Fail/)
    },
  )

  it("renders a named region and ratio with no client-only setup", () => {
    expect(
      renderToString(<ContrastPreview label="Palette check" foreground="#f00" background="#fff" />),
    ).toContain('aria-label="Palette check"')
    expect(renderToString(<ContrastPreview foreground="#f00" background="#fff" />)).toContain("3.99:1")
  })
})
