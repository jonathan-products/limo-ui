import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempDisposableSync, readdirSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, sep } from "node:path"

function pack(destination) {
  const raw = execFileSync("npm", ["pack", "--pack-destination", destination, "--json", "--silent"], {
    encoding: "utf8",
  })
  const [archive] = JSON.parse(raw)
  const outputs = readdirSync("src", { recursive: true })
    .filter((path) => /\.tsx?$/.test(path))
    .flatMap((path) => {
      const stem = path
        .split(sep)
        .join("/")
        .replace(/\.tsx?$/, "")
      return ["dist/" + stem + ".js", "dist/" + stem + ".d.ts"]
    })
  const expected = [
    "LICENSE",
    "README.md",
    "package.json",
    "dist/styles.css",
    "dist/tokens.css",
    ...outputs,
  ]
  assert.deepEqual(
    new Set(archive.files.map(({ path }) => path)),
    new Set(expected),
    "Unexpected package contents",
  )
  return join(destination, archive.filename)
}

const consumer = `
  import assert from "node:assert/strict"
  import { readFileSync } from "node:fs"
  import { createElement as h, version } from "react"
  import { renderToString } from "react-dom/server"
  import { EventCalendar, RichTextEditor, TransferList, ActivityTimeline, CombinedChart, PowerSearch, ChatMessageList, CommentPin, NavigationStack, DataGrid, ChatComposer, Button, OverflowList, SelectableCardGroup, AIChat, MultiStepForm, TeamAccess, WorkflowSurface, AdaptiveHeight, useRowSelection, LimoLocaleProvider } from "@limo-ui/react"

  const css = readFileSync(new URL(import.meta.resolve("@limo-ui/react/styles.css")), "utf8")
  assert.ok(css.includes(".limo-composer") && css.includes(".limo-select-popup") && !css.includes("@import"))
  assert.ok(css.includes(".limo-workflow-surface"))
  assert.ok(css.includes(".limo-overflow-list") && css.includes(".limo-selectable-card"))
  for (const selector of [".limo-navigation-stack", ".limo-power-search", ".limo-comment-pin", ".limo-chat-viewport", ".limo-grid-filter", ".limo-draft-file"]) {
    assert.ok(css.includes(selector), "Missing " + selector)
  }
  for (const selector of [".limo-schedule-row", ".limo-link-tools", "[data-windowed]", ".limo-transfer-priority", ".limo-touch-sheet", ".limo-combined-key", ".limo-activity-instant", ".limo-tour-ring"]) {
    assert.ok(css.includes(selector), "Missing " + selector)
  }
  const review = renderToString(h("div", {},
    h(EventCalendar, { events: [], defaultView: "day", timeZone: "UTC", agendaLabel: "Daily agenda" }),
    h(RichTextEditor, { label: "Release notes" }),
    h(TransferList, { label: "Recipients", options: [{ value: "qa", label: "Testing" }], defaultValue: ["qa"], reorderable: true }),
    h(ActivityTimeline, { items: [{ id: "one", title: "Started", timeLabel: "At noon", dateTime: "2026-01-01T12:00:00Z", timeMode: "elapsed" }] }),
    h(CombinedChart, { label: "Outcomes", data: [{ label: "June", value: null, comparison: 40 }] }),
    h(PowerSearch, { label: "Look up records", fields: [] }),
    h(CommentPin, { label: "Review drawing", threads: [], activeId: null, onActiveChange: () => {} }, "Illustration"),
    h(ChatMessageList, { messages: [{ id: "intro", role: "user", content: "Earlier question" }] }),
    h(NavigationStack, { label: "Setup", screens: [{ id: "root", title: "Alerts", render: () => "Set reminder" }] }),
    h(DataGrid, { label: "Open items", rows: [{id: "one"}], columns: [{ id: "task", label: "Task", value: row => row.id, filterable: true }], getChildren: () => [] }),
    h(ChatComposer, { allowAttachments: true, pasteTextThreshold: 50, onSend: () => {} }),
  ))
  for (const text of ["Daily agenda", "Release notes", "Recipients", "Started", "June: No data, 40", "Look up records", "Review drawing", "Earlier question", "Set reminder", "treegrid", "Filter Task", "Attach text"]) {
    assert.ok(review.includes(text), "Server output missing " + text)
  }
  const choices = renderToString(h(SelectableCardGroup, {
    label: "Alerts", name: "schedule", value: "daily", onValueChange: () => {},
    options: [{ value: "daily", label: "Daily digest" }],
  }))
  assert.match(choices, /type="radio"/)
  assert.ok(choices.includes("Daily digest") && choices.includes("checked"))
  const actions = renderToString(h(OverflowList, {
    "aria-label": "File actions", onSelect: () => {},
    items: [{ id: "archive", label: "Archive" }, { id: "share", label: "Share" }],
  }))
  assert.equal(actions.match(/<button /g)?.length, 2)
  assert.ok(actions.includes("Archive") && actions.includes("Share"))
  assert.equal(typeof useRowSelection, "function")
  const html = renderToString(h("div", {},
    h(Button, {}, "Ready"),
    h(AdaptiveHeight, {}, h(WorkflowSurface, {
      nodes: [{id: "task", label: "Independent node", x: 20, y: 30}],
      edges: [],
    })),
    h(AIChat, { messages: [], onSend: () => {} }),
    h(MultiStepForm, { steps: [{ label: "Start", content: "Hello" }], onComplete: () => {} }),
    h(TeamAccess, { members: [{ id: "1", name: "Ava", role: "Editor" }], roles: ["Editor", "Viewer"], onRoleChange: () => {} }),
  ))
  for (const word of ["Ready", "Independent node", "Ask anything", "Start", "Finish", "Role for Ava", "limo-select"]) {
    assert.ok(html.includes(word), "Missing " + word)
  }
  const localized = renderToString(h(LimoLocaleProvider, { locale: "zh-CN" }, h(AIChat, { messages: [], onSend: () => {} })))
  assert.ok(localized.includes("问问我吧…"), "Provider locale did not reach the packed AIChat")
  const explicit = renderToString(h(LimoLocaleProvider, { locale: "zh-CN" }, h(AIChat, { messages: [], onSend: () => {}, placeholder: "Caller placeholder" })))
  assert.ok(explicit.includes("Caller placeholder"), "Caller strings must take precedence over built-in translations")
  console.log("Verified the packed library with React " + version)
`

function verify(archive, version, cwd) {
  mkdirSync(cwd)
  const run = (bin, args) => execFileSync(bin, args, { cwd, stdio: "inherit" })
  writeFileSync(join(cwd, "package.json"), JSON.stringify({ name: "limo-consumer", private: true }))
  writeFileSync(join(cwd, "app.mjs"), consumer)
  run("npm", [
    "install",
    "--no-fund",
    "--no-audit",
    "--ignore-scripts",
    "--prefer-offline",
    archive,
    "react@" + version,
    "react-dom@" + version,
  ])
  run(process.execPath, ["app.mjs"])
}

const temp = mkdtempDisposableSync(join(tmpdir(), "limo-app-"))
try {
  const archive = pack(temp.path)
  for (const version of ["18.2.0", "19"]) verify(archive, version, join(temp.path, version))
} finally {
  temp.remove()
}
