import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { AspectRatio, Container, Grid, Heading, Link, ScrollArea, Stack, Text } from "../src/foundations/layout"

describe("layout primitives", () => {
  it("keeps typography semantic while allowing a separate visual size", () => {
    render(
      <>
        <Heading level={3} size="lg" id="title">Release notes</Heading>
        <Text as="span" tone="muted">Updated today</Text>
        <Text>36 changes</Text>
        <Link href="#title">Read the notes</Link>
      </>,
    )
    expect(screen.getByRole("heading", { level: 3 })).toHaveAttribute("data-size", "lg")
    expect(screen.getByText("Updated today").tagName).toBe("SPAN")
    expect(screen.getByText("Updated today")).toHaveAttribute("data-tone", "muted")
    expect(screen.getByText("36 changes").tagName).toBe("P")
    expect(screen.getByRole("link", { name: "Read the notes" })).toHaveAttribute("href", "#title")
  })

  it("exposes layout options and keeps intrinsic sizes within the container", () => {
    render(
      <Container size="sm" data-testid="container">
        <Stack direction="row" gap={2} wrap data-testid="stack">Controls</Stack>
        <Grid minColumnWidth="12rem" data-testid="grid">Workspaces</Grid>
        <Grid columns={3} data-testid="fixed">Columns</Grid>
      </Container>,
    )
    expect(screen.getByTestId("container")).toHaveAttribute("data-size", "sm")
    expect(screen.getByTestId("stack")).toHaveAttribute("data-direction", "row")
    expect(screen.getByTestId("stack")).toHaveAttribute("data-wrap", "")
    expect(screen.getByTestId("stack")).toHaveStyle({ "--limo-layout-gap": "var(--limo-space-2)" })
    expect(screen.getByTestId("grid").style.getPropertyValue("--limo-grid-columns")).toContain("min(100%, 12rem)")
    expect(screen.getByTestId("fixed")).toHaveStyle({ "--limo-grid-columns": "repeat(3, minmax(0, 1fr))" })
  })

  it("names the keyboard-scrollable region and falls back to a square for an invalid ratio", () => {
    render(
      <ScrollArea aria-label="Downloads" maxHeight="15rem">
        <AspectRatio ratio={0} data-testid="square">Cover</AspectRatio>
        <AspectRatio ratio={16 / 9} data-testid="landscape">Video</AspectRatio>
      </ScrollArea>,
    )
    expect(screen.getByRole("region", { name: "Downloads" })).toHaveAttribute("tabindex", "0")
    expect(screen.getByRole("region", { name: "Downloads" })).toHaveStyle({ maxBlockSize: "15rem" })
    expect(screen.getByTestId("square")).toHaveStyle({ aspectRatio: "1" })
    expect(screen.getByTestId("landscape")).toHaveStyle({ aspectRatio: String(16 / 9) })
  })
})
