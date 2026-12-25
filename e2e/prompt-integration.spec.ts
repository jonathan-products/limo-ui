import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

const setupGuide = "https://limoui.com/setup-prompt.md"
const desktopAgents = [
  { name: "Codex", endpoint: "codex://new", param: "prompt" },
  { name: "Claude Code", endpoint: "claude://code/new", param: "q" },
  { name: "Cursor", endpoint: "cursor://anysphere.cursor-deeplink/prompt", param: "text" },
  { name: "VS Code", endpoint: "vscode://agents/new", param: "prompt" },
  { name: "Antigravity", endpoint: "antigravity://open", param: "prompt" },
  { name: "Qoder", endpoint: "qoder://aicoding.aicoding-deeplink/chat", param: "text" },
  { name: "Zed", endpoint: "zed://agent", param: "prompt" },
  { name: "Pi via Pane", endpoint: "pane://new", param: "prompt" },
]

test("Installation opens with the compact prompt above manual setup", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Installation" }).click()
  await expect(page).toHaveURL("/#/docs/installation")
  await expect(page.getByRole("heading", { level: 1, name: "Prompt", exact: true })).toBeInViewport()
  const manual = page.getByRole("heading", { level: 2, name: "Manual Installation", exact: true })
  await expect(manual).toBeVisible()
  await expect(page.locator("pre").filter({ hasText: "npm ci" })).toBeVisible()

  const copy = page.getByRole("button", { name: /Copy setup prompt/ })
  const lines = await copy.getByText(setupGuide, { exact: false }).evaluate(async (element) => {
    await document.fonts.ready
    const range = document.createRange()
    range.selectNodeContents(element)
    return range.getClientRects().length
  })
  expect(lines).toBe(1)
  const launcher = page.getByRole("link", { name: "Open in Codex", exact: true })
  const chooser = page.getByRole("button", { name: "Choose an agent", exact: true })
  await expect(launcher).toBeVisible()
  await expect(chooser).toBeVisible()
  const copyBounds = (await copy.boundingBox())!
  expect((await launcher.boundingBox())!.x).toBeGreaterThanOrEqual(copyBounds.x + copyBounds.width)
  expect((await manual.boundingBox())!.y).toBeGreaterThan(copyBounds.y + copyBounds.height)
})

test("the mobile menu and existing setup addresses lead to the combined installation page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto("/")
  await page.getByRole("button", { name: "Open navigation" }).click()
  await page.getByRole("dialog").getByRole("link", { name: "Installation", exact: true }).click()
  await expect(page).toHaveURL("/#/docs/installation")
  await expect(page.getByRole("heading", { level: 1, name: "Prompt", exact: true })).toBeInViewport()

  for (const route of ["/#/docs", "/#/docs/prompt"]) {
    await page.goto(route)
    await expect(page.getByRole("heading", { level: 1, name: "Prompt", exact: true })).toBeVisible()
    await expect(page.getByRole("heading", { name: "Manual Installation", exact: true })).toBeVisible()
  }
})

test("the setup page copies the prompt and offers an agent menu", async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto("/#/docs/installation")

  await expect(page.getByRole("heading", { name: "Prompt", exact: true })).toBeInViewport()
  const codex = page.getByRole("link", { name: "Open in Codex", exact: true })
  await expect(codex).toBeVisible()
  const copy = page.getByRole("button", { name: /Copy setup prompt/ })
  const sentence = (await copy.getByText(setupGuide, { exact: false }).textContent())!.trim()
  expect(sentence).toMatch(/^[^\r\n]+$/)
  expect(sentence.endsWith(setupGuide)).toBe(true)
  await copy.click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(sentence)

  expect(new URL((await codex.getAttribute("href"))!).searchParams.get("prompt")).toBe(sentence)

  const chooser = page.getByRole("button", { name: "Choose an agent", exact: true })
  await chooser.focus()
  await chooser.press("ArrowDown")
  const menu = page.getByRole("menu")
  await expect(menu).toBeVisible()
  for (const { name, endpoint, param } of desktopAgents) {
    const destination = menu.getByRole("menuitem", { name: `Open in ${name}`, exact: true })
    await expect(destination).toBeVisible()
    const href = await destination.getAttribute("href")
    expect(href?.split("?")[0]).toBe(endpoint)
    expect(new URL(href!).searchParams.get(param)).toBe(sentence)
  }
  const qoder = menu.getByRole("menuitem", { name: "Open in Qoder", exact: true })
  const qoderUrl = new URL((await qoder.getAttribute("href"))!)
  expect(qoderUrl.searchParams.get("mode")).toBe("agent")
  expect(qoderUrl.searchParams.get("isNewChat")).toBe("true")
  const pane = menu.getByRole("menuitem", { name: "Open in Pi via Pane", exact: true })
  expect(new URL((await pane.getAttribute("href"))!).searchParams.get("agent")).toBe("pi")
  await expect(menu.getByRole("menuitem", { name: "Open in Conductor", exact: true })).toHaveAttribute(
    "href",
    `conductor://prompt=${encodeURIComponent(sentence)}`,
  )
  await expect(
    menu.getByRole("menuitem", { name: "WorkBuddy Copy & open", exact: true }),
  ).not.toHaveAttribute("href", /.+/)
  await expect(menu.getByRole("menuitem", { name: "Open in Pi", exact: true })).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await expect(menu).toHaveCSS("opacity", "1")
  const { violations } = await new AxeBuilder({ page })
    .include(".agent-menu")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([])
  await page.keyboard.press("Escape")
  await expect(menu).toBeHidden()
  await expect(chooser).toBeFocused()
})

test("WorkBuddy copies the prompt before handing off to the app", async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/#/docs/installation")
  const copy = page.getByRole("button", { name: /Copy setup prompt/ })
  const sentence = await copy.getByText(setupGuide, { exact: false }).textContent()

  await page.evaluate(async () => {
    await navigator.clipboard.writeText("Unrelated text")
    document.addEventListener("click", (event) => {
      if (event.defaultPrevented || !(event.target instanceof Element)) return
      const link = event.target.closest<HTMLAnchorElement>('a[href="workbuddy://home"]')
      if (!link) return
      event.preventDefault()
      document.documentElement.dataset.testWorkBuddyHref = link.href
    })
  })
  await page.getByRole("button", { name: "Choose an agent", exact: true }).click()
  await page.getByRole("menuitem", { name: "WorkBuddy Copy & open", exact: true }).click()
  await expect(page.locator("html")).toHaveAttribute("data-test-work-buddy-href", "workbuddy://home")
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(sentence)
  await expect(
    page.getByRole("button", { name: "Copy prompt and open WorkBuddy", exact: true }),
  ).toBeVisible()
})

test("WorkBuddy waits for clipboard completion from the narrow menu and selected action", async ({
  page,
}) => {
  await page.setViewportSize({ width: 224, height: 350 })
  await page.goto("/#/docs/installation")
  const html = page.locator("html")
  await page.evaluate(() => {
    const root = document.documentElement
    root.dataset.handoffs = "0"
    root.dataset.clipboardWrites = "0"
    let resolveWrite: () => void
    let rejectWrite: () => void
    Object.defineProperty(navigator.clipboard, "writeText", {
      value: () =>
        new Promise<void>((resolve, reject) => {
          root.dataset.clipboard = "pending"
          root.dataset.clipboardWrites = String(Number(root.dataset.clipboardWrites) + 1)
          resolveWrite = () => {
            root.dataset.clipboard = "copied"
            resolve()
          }
          rejectWrite = () => {
            root.dataset.clipboard = "denied"
            reject(new DOMException("Denied", "NotAllowedError"))
          }
        }),
    })
    document.addEventListener("test:clipboard-resolve", () => resolveWrite())
    document.addEventListener("test:clipboard-reject", () => rejectWrite())
    document.addEventListener("click", (event) => {
      if (event.defaultPrevented || !(event.target instanceof Element)) return
      if (!event.target.closest('a[href="workbuddy://home"]')) return
      event.preventDefault()
      root.dataset.handoffs = String(Number(root.dataset.handoffs) + 1)
      root.dataset.clipboardAtHandoff = root.dataset.clipboard
    })
  })

  const chooser = page.getByRole("button", { name: "Choose an agent", exact: true })
  await chooser.click()
  await page.getByRole("menuitem", { name: "WorkBuddy Copy & open", exact: true }).click()
  await expect(html).toHaveAttribute("data-clipboard", "pending")
  await expect(html).toHaveAttribute("data-handoffs", "0")
  await expect(chooser).toBeFocused()
  const selected = page.getByRole("button", { name: "Copy prompt and open WorkBuddy", exact: true })
  await selected.press("Enter")
  await expect(html).toHaveAttribute("data-clipboard-writes", "1")
  await page.evaluate(() => document.dispatchEvent(new Event("test:clipboard-resolve")))
  await expect(html).toHaveAttribute("data-handoffs", "1")
  await expect(html).toHaveAttribute("data-clipboard-at-handoff", "copied")
  const manualOpen = page.getByRole("link", { name: "Open WorkBuddy", exact: true })
  await expect(manualOpen).toBeInViewport({ ratio: 1 })
  await manualOpen.click()
  await expect(html).toHaveAttribute("data-handoffs", "2")

  await selected.evaluate((button) => window.scrollBy(0, button.getBoundingClientRect().top - 16))
  await selected.press("Enter")
  await expect(html).toHaveAttribute("data-clipboard", "pending")
  await expect(html).toHaveAttribute("data-handoffs", "2")
  await page.evaluate(() => document.dispatchEvent(new Event("test:clipboard-reject")))
  await expect(
    page.getByRole("status").filter({ hasText: "Copy the prompt and paste it into WorkBuddy." }),
  ).toBeInViewport({ ratio: 1 })
  await expect(html).toHaveAttribute("data-handoffs", "2")
})

test("the setup copy control shares the row background in both themes", async ({ page }) => {
  await page.goto("/#/docs/installation")
  const copy = page.getByRole("button", { name: /Copy setup prompt/ })
  await expect(copy).toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  await expect(page.locator("html")).toHaveAttribute("data-limo-theme", "dark")
  await expect(copy).toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
})

test("the setup prompt points to a Markdown guide with complete install instructions", async ({
  request,
}) => {
  const guide = await request.get(new URL(setupGuide).pathname)
  await expect(guide).toBeOK()
  const text = await guide.text()
  expect(text).toContain("npm pack")
  expect(text).toContain("@limo-ui/react/styles.css")
})

test("component pages offer a tailored prompt and their working example source", async ({
  context,
  page,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/#/components/Button")

  await expect(page.getByRole("button", { name: "Add item", exact: true })).toBeVisible()
  await page.getByRole("link", { name: "Prompt", exact: true }).click()
  await expect(page).toHaveURL("/#/components/Button/prompt")
  await expect(page.getByRole("heading", { name: "Prompt", exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Copy prompt", exact: true }).click()
  await expect(page.getByRole("button", { name: "Copied", exact: true })).toBeVisible()
  const prompt = await page.evaluate(() => navigator.clipboard.readText())
  expect(prompt).toContain("Button")
  expect(prompt).toContain("@limo-ui/react")
  expect(prompt).toContain("onClick")
  await page.getByRole("button", { name: "Choose an agent", exact: true }).click()
  const claude = page.getByRole("menuitem", { name: "Open in Claude Code", exact: true })
  await expect(claude).toBeVisible()
  expect(new URL((await claude.getAttribute("href"))!).searchParams.get("q")).toBe(prompt)
  await page.keyboard.press("Escape")

  await page.getByRole("link", { name: "Code Example", exact: true }).click()
  await expect(page).toHaveURL("/#/components/Button/code")
  await expect(page.getByRole("heading", { name: "Code Example", exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Copy code", exact: true }).click()
  await expect(page.getByRole("button", { name: "Copied", exact: true })).toBeVisible()
  const code = await page.evaluate(() => navigator.clipboard.readText())
  expect(code).toContain('import { Button } from "@limo-ui/react"')
  expect(code).toContain("setCount")
})
