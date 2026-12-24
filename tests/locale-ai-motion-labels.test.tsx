import { renderToString } from "react-dom/server"
import { expect, it } from "vitest"
import { LimoLocaleProvider, ThinkingOrb, PixelReveal } from "@limo-ui/react"

it("localizes all default thinking-orb accessibility states without overriding caller labels or decorative mode", () => {
  const labels = {
    idle: "空闲",
    thinking: "思考中",
    searching: "搜索中",
    working: "处理中",
    composing: "撰写中",
  } as const
  for (const state of Object.keys(labels) as (keyof typeof labels)[]) {
    expect(
      renderToString(
        <LimoLocaleProvider locale="zh-CN">
          <ThinkingOrb state={state} />
        </LimoLocaleProvider>,
      ),
    ).toContain('aria-label="' + labels[state] + '"')
  }
  expect(renderToString(<ThinkingOrb state="thinking" />)).toContain('aria-label="Thinking"')
  expect(
    renderToString(
      <LimoLocaleProvider locale="zh-CN">
        <ThinkingOrb state="thinking" label="Host label" />
      </LimoLocaleProvider>,
    ),
  ).toContain('aria-label="Host label"')
  const decorative = renderToString(
    <LimoLocaleProvider locale="zh-CN">
      <ThinkingOrb state="thinking" decorative />
    </LimoLocaleProvider>,
  )
  expect(decorative).not.toContain("aria-label")
  expect(decorative).toContain('aria-hidden="true"')
})

it("localizes pixel reveal's visible/live status defaults without overriding caller labels", () => {
  expect(renderToString(<PixelReveal status="generating" alt="Host alt" />)).toContain("Generating image")
  expect(
    renderToString(
      <LimoLocaleProvider locale="zh-CN">
        <PixelReveal status="generating" alt="Host alt" />
      </LimoLocaleProvider>,
    ),
  ).toContain("正在生成图片")
  expect(
    renderToString(
      <LimoLocaleProvider locale="zh-CN">
        <PixelReveal status="error" alt="Host alt" />
      </LimoLocaleProvider>,
    ),
  ).toContain("图片不可用")
  const custom = renderToString(
    <LimoLocaleProvider locale="zh-CN">
      <PixelReveal status="error" alt="Host alt" labels={{ error: "Host error" }} />
    </LimoLocaleProvider>,
  )
  expect(custom).toContain("Host error")
  expect(custom).not.toContain("图片不可用")
})
