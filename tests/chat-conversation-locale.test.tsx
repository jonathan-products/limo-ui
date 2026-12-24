import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { AIChat, ChatComposer } from "../src/ai/chat.js"
import {
  CollaborationStream,
  ConversationHistory,
  FollowUpQuestions,
  MessageActions,
  MessageBranches,
  ResponseComparison,
  ResponseFeedback,
} from "../src/ai/conversation.js"
import { LimoLocaleProvider } from "../src/locale.js"
import { CopyButton } from "../src/foundations/content.js"

describe("localized chat and conversation primitives", () => {
  it("translates the composer defaults without resetting text, file state or callbacks", async () => {
    const user = userEvent.setup()
    const send = vi.fn()
    const { rerender } = render(
      <LimoLocaleProvider locale="en">
        <ChatComposer allowAttachments onSend={send} />
      </LimoLocaleProvider>,
    )
    const file = new File(["example"], "raw-data.txt")
    await user.upload(screen.getByLabelText("Attach files"), file)
    await user.type(screen.getByRole("textbox", { name: "Message" }), "English user input")
    rerender(
      <LimoLocaleProvider locale="zh-CN">
        <ChatComposer allowAttachments onSend={send} />
      </LimoLocaleProvider>,
    )
    const input = screen.getByRole("textbox", { name: "消息" })
    expect(input).toHaveValue("English user input")
    expect(input).toHaveAttribute("placeholder", "问问我吧…")
    expect(screen.getByRole("button", { name: "添加附件" })).toBeVisible()
    expect(screen.getByRole("button", { name: "移除 raw-data.txt" })).toBeVisible()
    await user.click(screen.getByRole("button", { name: "发送消息" }))
    expect(send).toHaveBeenCalledExactlyOnceWith("English user input", [file])
  })

  it("preserves explicit caller labels and content, localizes loading, stop and retry", () => {
    const retry = vi.fn()
    const stop = vi.fn()
    const messages = [{ id: "a", role: "assistant" as const, content: "Raw response" }]
    const { rerender } = render(
      <LimoLocaleProvider locale="zh-CN">
        <AIChat
          messages={messages}
          onSend={vi.fn()}
          label="My custom label"
          placeholder=""
          loading
          onStop={stop}
        />
      </LimoLocaleProvider>,
    )
    expect(screen.getByRole("log", { name: "对话" })).toHaveTextContent("助手：Raw response")
    expect(screen.getByRole("textbox", { name: "My custom label" })).toHaveAttribute("placeholder", "")
    expect(screen.getByText("正在思考…")).toBeVisible()
    fireEvent.click(screen.getByRole("button", { name: "停止回复" }))
    expect(stop).toHaveBeenCalledOnce()
    rerender(
      <LimoLocaleProvider locale="zh-CN">
        <AIChat
          messages={messages}
          conversationLabel="Custom conversation"
          onSend={vi.fn()}
          error="Custom error"
          onRetry={retry}
        />
      </LimoLocaleProvider>,
    )
    expect(screen.getByRole("log", { name: "Custom conversation" })).toHaveTextContent("Raw response")
    expect(screen.getByRole("alert")).toHaveTextContent("Custom error")
    fireEvent.click(screen.getByRole("button", { name: "重试" }))
    expect(retry).toHaveBeenCalledOnce()
  })

  it("localizes history search, empty states and feedback without translating user-entered data", async () => {
    const user = userEvent.setup()
    const select = vi.fn()
    const feedback = vi.fn()
    const detail = vi.fn()
    render(
      <LimoLocaleProvider locale="zh-CN">
        <ConversationHistory items={[{ id: "a", title: "Raw title" }]} onSelect={select} />
        <ConversationHistory label="Custom history" items={[]} onSelect={select} />
        <ResponseFeedback onValueChange={feedback} onDetailSubmit={detail} />
      </LimoLocaleProvider>,
    )
    const history = within(screen.getByRole("navigation", { name: "对话记录" }))
    expect(history.getByRole("button", { name: "Raw title" })).toBeVisible()
    await user.type(history.getByRole("searchbox", { name: "搜索对话" }), "nomatch")
    expect(history.getByText("没有匹配的对话。")).toBeVisible()
    await user.click(history.getByRole("button", { name: "清除搜索" }))
    await user.click(history.getByRole("button", { name: "Raw title" }))
    expect(select).toHaveBeenCalledExactlyOnceWith("a")
    expect(
      within(screen.getByRole("navigation", { name: "Custom history" })).getByText("暂无对话。"),
    ).toBeVisible()
    await user.click(screen.getByRole("button", { name: "没有帮助" }))
    expect(feedback).toHaveBeenCalledExactlyOnceWith("negative")
    await user.type(screen.getByRole("textbox", { name: "还有哪些地方可以改进？" }), "My feedback")
    await user.click(screen.getByRole("button", { name: "发送反馈" }))
    expect(detail).toHaveBeenCalledExactlyOnceWith("My feedback")
    expect(screen.getByText("反馈已发送。")).toBeVisible()
  })

  it("localizes adjacent conversation controls and retains stable branch IDs", () => {
    const change = vi.fn()
    render(
      <LimoLocaleProvider locale="zh-CN">
        <MessageActions onEdit={vi.fn()} onRetry={vi.fn()} />
        <MessageBranches
          branches={[
            { id: "a", content: "Raw A" },
            { id: "b", content: "Raw B" },
          ]}
          onValueChange={change}
        />
        <FollowUpQuestions questions={[{ id: "q", question: "Raw question" }]} onAsk={vi.fn()} />
        <ResponseComparison variants={[]} />
        <CollaborationStream
          events={[{ id: "a", author: "Alice", recipient: "Bob", content: "Raw activity" }]}
        />
        <CollaborationStream events={[]} label="Empty stream" />
      </LimoLocaleProvider>,
    )
    expect(screen.getByRole("group", { name: "消息操作" })).toBeVisible()
    expect(screen.getByRole("button", { name: "编辑" })).toBeVisible()
    expect(screen.getByText("第 1 / 2 个")).toBeVisible()
    fireEvent.click(screen.getByRole("button", { name: "下一分支" }))
    expect(change).toHaveBeenCalledExactlyOnceWith("b")
    expect(screen.getByText("Raw B")).toBeVisible()
    expect(screen.getByText("第 2 / 2 个")).toBeVisible()
    expect(screen.getByText("Raw question")).toBeVisible()
    expect(screen.getByText("暂无可比较的回复。")).toBeVisible()
    expect(screen.getByText("发给 Bob")).toBeVisible()
    expect(screen.getByText("Raw activity")).toBeVisible()
    expect(screen.getByText("暂无动态。")).toBeVisible()
  })
})

it("does not mistake a translated role prefix for new model output while detached", () => {
  const reply = { id: "a", role: "assistant" as const, content: <p>Reply</p> }
  const send = vi.fn()
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <AIChat messages={[reply]} onSend={send} />
    </LimoLocaleProvider>,
  )
  const log = screen.getByRole("log", { name: "Conversation" })
  Object.defineProperties(log, {
    clientHeight: { value: 100 },
    scrollHeight: { value: 500 },
  })
  log.scrollTop = 400
  rerender(
    <LimoLocaleProvider locale="en">
      <AIChat messages={[reply]} onSend={send} />
    </LimoLocaleProvider>,
  )
  fireEvent.scroll(log, { target: { scrollTop: 0 } })
  const jump = screen.getByRole("button", { name: "Jump to latest" })
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <AIChat messages={[{ ...reply, content: <p>Reply</p> }]} onSend={send} />
    </LimoLocaleProvider>,
  )
  expect(log).toHaveAccessibleName("对话")
  expect(log.scrollTop).toBe(0)
  expect(jump).toHaveAccessibleName("跳至最新消息")
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <AIChat messages={[{ ...reply, content: <p>Reply with new tokens</p> }]} onSend={send} />
    </LimoLocaleProvider>,
  )
  expect(jump).toHaveAccessibleName("跳至最新消息，有新内容")
  expect(log.scrollTop).toBe(0)
})

it("localizes message copying and its existing status without changing supplied copy text or overrides", async () => {
  const user = userEvent.setup()
  const copy = vi.fn(async () => {})
  const raw = "<code>Copy failed</code>"
  const fail = vi.fn(async () => {
    throw new Error("offline")
  })
  const { rerender } = render(
    <LimoLocaleProvider locale="zh-CN">
      <MessageActions copyText={raw} copy={copy} />
      <CopyButton text={raw} copy={copy} copiedLabel="Host copied" errorLabel="Host failed">
        Host copy
      </CopyButton>
      <CopyButton text={raw} copy={fail}>
        Try copy
      </CopyButton>
    </LimoLocaleProvider>,
  )
  await user.click(screen.getByRole("button", { name: "复制" }))
  expect(copy).toHaveBeenCalledWith(raw)
  expect(await screen.findByText("已复制")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "Host copy" }))
  expect(await screen.findByText("Host copied")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "Try copy" }))
  expect(await screen.findByText("复制失败")).toBeVisible()
  rerender(
    <LimoLocaleProvider locale="en">
      <MessageActions copyText={raw} copy={copy} />
      <CopyButton text={raw} copy={fail} copiedLabel="Host copied" errorLabel="Host failed">
        Host copy
      </CopyButton>
      <CopyButton text={raw} copy={fail}>
        Try copy
      </CopyButton>
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("button", { name: "Copy" })).toBeVisible()
  expect(screen.getByText("Copied")).toBeVisible()
  expect(screen.getByText("Copy failed")).toBeVisible()
  expect(screen.getByText("Host copied")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "Host copy" }))
  expect(await screen.findByText("Host failed")).toBeVisible()
  expect(fail).toHaveBeenCalledWith(raw)
})
