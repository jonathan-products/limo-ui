import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { LimoLocaleProvider } from "../src/locale.js"
import { QRCode } from "../src/foundations/content.js"
import { ColorArea } from "../src/foundations/ColorArea.js"
import { AlertDialog } from "../src/foundations/disclosure.js"

it("translates QR defaults but keeps its original payload, path and explicit labels", () => {
  const value = "https://example.test/path"
  const { container, rerender } = render(
    <LimoLocaleProvider locale="en">
      <QRCode value={value} />
    </LimoLocaleProvider>,
  )
  const code = screen.getByRole("img", { name: "QR code" })
  const path = container.querySelector("svg path")?.getAttribute("d")
  expect(path).toBeTruthy()
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <QRCode value={value} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("img", { name: "二维码" })).toBe(code)
  expect(container.querySelector("svg path")?.getAttribute("d")).toBe(path)
  expect(screen.getByText(value)).toBeVisible()
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <QRCode value="" />
    </LimoLocaleProvider>,
  )
  expect(screen.getByText("二维码不可用")).toBeVisible()
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <QRCode value="" unavailableLabel="Host fallback" />
    </LimoLocaleProvider>,
  )
  expect(screen.getByText("Host fallback")).toBeVisible()
})

it("localizes color axes without changing selected channels or dispatching extra changes", () => {
  const onChange = vi.fn()
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <ColorArea label="Host color" hue={120} onValueChange={onChange} />
    </LimoLocaleProvider>,
  )
  const saturation = screen.getByRole("slider", { name: "Saturation" })
  fireEvent.change(saturation, { target: { value: "65" } })
  expect(onChange).toHaveBeenCalledExactlyOnceWith({ saturation: 65, brightness: 80 })
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <ColorArea label="Host color" hue={120} onValueChange={onChange} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("slider", { name: "饱和度" })).toBe(saturation)
  expect(saturation).toHaveValue("65")
  expect(screen.getByRole("slider", { name: "亮度" })).toHaveValue("80")
  expect(onChange).toHaveBeenCalledOnce()
})

it("translates an open alert dialog action and preserves host title and action", async () => {
  const user = userEvent.setup()
  const confirm = vi.fn()
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <AlertDialog trigger={<button>Open host alert</button>} title="Host title" onConfirm={confirm} />
    </LimoLocaleProvider>,
  )
  await user.click(screen.getByRole("button", { name: "Open host alert" }))
  expect(screen.getByRole("button", { name: "Cancel" })).toBeVisible()
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <AlertDialog trigger={<button>Open host alert</button>} title="Host title" onConfirm={confirm} />
    </LimoLocaleProvider>,
  )
  const dialog = screen.getByRole("alertdialog", { name: "Host title" })
  expect(within(dialog).getByRole("button", { name: "取消" })).toBeVisible()
  await user.click(within(dialog).getByRole("button", { name: "确认" }))
  expect(confirm).toHaveBeenCalledOnce()
})
