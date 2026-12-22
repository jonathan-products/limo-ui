import { expect, test } from "@playwright/test"

test("every gallery example follows its content and respects reduced motion", async ({ page }) => {
  test.setTimeout(120_000)
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.goto("/#/components")
  const previews = page.locator(".example .preview[data-component]")
  await previews.first().waitFor()
  const total = await page
    .getByRole("navigation", { name: "Filter components" })
    .getByRole("button", { name: /^All\s*\d+/ })
    .innerText()
  const count = Number(total.replace(/\D/g, ""))
  // Gallery previews mount near the viewport. Visit each card before checking its contents.
  const cards = page.locator(".example")
  await expect(cards).toHaveCount(count)
  for (let index = 0; index < count; index++) {
    const card = cards.nth(index)
    await card.scrollIntoViewIfNeeded()
    await expect(card.locator(".preview[data-component]")).toHaveCount(1)
  }
  await expect(previews).toHaveCount(count)
  await page.emulateMedia({ reducedMotion: "reduce" })
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 800 })
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    await expect
      .poll(() =>
        previews.evaluateAll((items) =>
          items
            .filter((item) => {
              const wrapper = item.querySelector(":scope > .limo-adaptive")
              return (
                !wrapper ||
                getComputedStyle(wrapper).transitionDuration !== "0s" ||
                Math.abs(
                  wrapper.getBoundingClientRect().height -
                    wrapper.firstElementChild!.getBoundingClientRect().height,
                ) > 1 ||
                item.getAnimations({ subtree: true }).some((effect) => effect.playState === "running")
              )
            })
            .map((item) => item.getAttribute("data-component")),
        ),
      )
      .toEqual([])
  }
  expect(errors).toEqual([])
})

test("a selected tree row stays aligned as earlier branches change inside a scrollport", async ({
  page,
}) => {
  await page.goto("/#/components/TreeView")
  const tree = page.getByRole("tree")
  await tree.evaluate((el) => Object.assign(el.style, { height: "125px", overflowY: "auto" }))
  await tree.focus()
  await tree.press("End")
  await tree.press("Enter")
  await expect(tree.getByRole("treeitem", { selected: true })).toHaveText("Releases")
  const toggle = tree.locator(".limo-tree-disclosure").first()
  await toggle.click()
  await expect(tree.getByText("Visual tokens")).toHaveCount(0)
  await expect
    .poll(() =>
      tree.evaluate((el) => {
        const rows = el.querySelector("[data-limo-row-selection]")!
        const selected = el.querySelector(".limo-tree-row[data-selected]")!
        const offset = new DOMMatrixReadOnly(getComputedStyle(rows, "::before").transform).m42
        return Math.abs(rows.getBoundingClientRect().top + offset - selected.getBoundingClientRect().top)
      }),
    )
    .toBeLessThan(1)
})

for (const [name, selector] of [
  ["AITask", ".limo-task"],
  ["ToolApproval", ".limo-tool-approval"],
  ["SankeyChart", ".limo-sankey"],
  ["BarChart", ".limo-report-chart"],
  ["GanttTimeline", ".limo-gantt"],
]) {
  test(name + " resizes with updates to open details", async ({ page }) => {
    await page.goto("/#/components/" + name)
    const root = page.locator(selector)
    const disclosure = root.locator("details").first()
    await disclosure.locator("summary").click()
    await disclosure.evaluate(async (el) => {
      await new Promise(requestAnimationFrame)
      await Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished))
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
    const start = await root.evaluate((el) => el.getBoundingClientRect().height)
    await page.addStyleTag({ content: ":root { --limo-duration: 2s }" })
    await disclosure.evaluate((el) => {
      const content = document.createElement("p")
      content.style.height = "80px"
      content.textContent = "Later content"
      el.append(content)
    })
    await expect
      .poll(() =>
        root.evaluate((el) =>
          el
            .getAnimations({ subtree: true })
            .some((a) => a instanceof CSSTransition && a.transitionProperty === "height"),
        ),
      )
      .toBe(true)
    await expect
      .poll(() => root.evaluate((el) => el.getBoundingClientRect().height))
      .toBeGreaterThan(start + 40)
  })
}

for (const [name, selector, trigger] of [
  ["AgentNetwork", ".limo-agent-network", "Evidence review"],
  ["DateRangeComparison", ".limo-date-range-comparison", "Compare with"],
]) {
  test(name + " fits content after changing the active view", async ({ page }) => {
    await page.goto("/#/components/" + name)
    const host = page.locator(selector)
    await expect(host).toBeVisible()
    await page.addStyleTag({ content: ":root { --limo-duration: 2s }" })
    if (name === "AgentNetwork") {
      await host.getByRole("button", { name: new RegExp(trigger) }).click()
    } else {
      const control = host.getByRole("combobox", { name: trigger })
      await control.press("Enter")
      await expect(page.getByRole("option", { name: "Previous period" })).toBeFocused()
      await page.keyboard.press("End")
      await expect(page.getByRole("option", { name: "Off" })).toBeFocused()
      await page.keyboard.press("Enter")
      await expect(control).toHaveText("Off")
      await expect(host.getByRole("status")).toHaveText("Comparison off")
    }
    await expect
      .poll(() =>
        host.evaluate((el) =>
          el
            .getAnimations({ subtree: true })
            .some((a) => a instanceof CSSTransition && a.transitionProperty === "height"),
        ),
      )
      .toBe(true)
  })
}

for (const [name, selector, content] of [
  ["Accordion", ".limo-accordion", ".limo-accordion-content"],
  ["Alert", ".limo-alert", "strong"],
  ["Result", ".limo-result", ".limo-result-details"],
  ["EmptyState", ".limo-empty-state", ".limo-empty-state-description"],
  ["Field", ".limo-field", "label"],
]) {
  test(
    name + " contains growing content from the first paint through the final layout",
    async ({ page }) => {
      await page.goto("/#/components/" + name)
      const host = page.locator(selector).first()
      if (name === "Accordion") await host.getByRole("button").first().click()
      const item = host.locator(content).first()
      await expect(item).toBeVisible()
      await expect(host.locator(".limo-adaptive").first()).toHaveAttribute("style", /height:/)
      await host.evaluate(async (el) => {
        await new Promise(requestAnimationFrame)
        await Promise.allSettled(el.getAnimations({ subtree: true }).map((a) => a.finished))
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        // Capture the browser event even if a short CSS transition finishes between test polls.
        el.addEventListener("transitionrun", (event) => {
          if ((event as TransitionEvent).propertyName === "height")
            el.setAttribute("data-height-transition", "")
        })
      })
      const contained = await item.evaluate(
        (el) =>
          new Promise<boolean>((resolve) => {
            const observer = new ResizeObserver(() => {
              observer.disconnect()
              const shell = el.closest(".limo-adaptive")!
              resolve(
                shell.getBoundingClientRect().bottom >= el.getBoundingClientRect().bottom ||
                  getComputedStyle(shell).overflowY === "clip",
              )
            })
            observer.observe(el)
            el.style.minHeight = "140px"
          }),
      )
      expect(contained).toBe(true)
      await expect(host).toHaveAttribute("data-height-transition", "")
      await expect
        .poll(() =>
          item.evaluate((el) => {
            const shell = el.closest(".limo-adaptive")!
            return (
              getComputedStyle(shell).overflowY === "visible" &&
              shell.getBoundingClientRect().bottom >= el.getBoundingClientRect().bottom
            )
          }),
        )
        .toBe(true)
    },
  )
}

test("the playground follows the notification spring without a second height transition", async ({
  page,
}) => {
  await page.goto("/#/playground")
  const control = page.getByRole("switch", { name: "Notifications" })
  const panel = page.locator(".demo-inner > .limo-adaptive").filter({ has: control })
  await expect(control).toBeChecked()
  await panel.evaluate((el) => {
    el.addEventListener("transitionrun", (event) => {
      if (event.target === el && (event as TransitionEvent).propertyName === "height")
        el.setAttribute("data-delayed", "")
    })
  })
  await control.click()
  await expect(panel.locator(".pref-body")).toHaveCount(0)
  await expect
    .poll(() =>
      panel.evaluate((el) =>
        Math.abs(el.getBoundingClientRect().height - el.firstElementChild!.getBoundingClientRect().height),
      ),
    )
    .toBeLessThan(1)
  await expect(panel).not.toHaveAttribute("data-delayed")
})
