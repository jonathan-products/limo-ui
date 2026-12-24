import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import {
  ColorField,
  ContrastPreview,
  DateField,
  DateTimeField,
  DurationField,
  LimoLocaleProvider,
  PasswordField,
  Stepper,
  WheelPicker,
  type LimoLocale,
} from "@limo-ui/react"

it("switches the password visibility label without remounting or resetting the value", () => {
  const field = (locale: LimoLocale, visibilityLabel?: string) => (
    <LimoLocaleProvider locale={locale}>
      <PasswordField
        aria-label="Secret"
        defaultValue="example-password"
        visibilityLabel={visibilityLabel}
      />
    </LimoLocaleProvider>
  )
  const view = render(field("en"))
  const input = screen.getByLabelText("Secret")
  fireEvent.click(screen.getByRole("button", { name: "Show password" }))
  view.rerender(field("zh-CN"))
  expect(screen.getByLabelText("Secret")).toBe(input)
  expect(input).toHaveAttribute("type", "text")
  expect(input).toHaveValue("example-password")
  expect(screen.getByRole("button", { name: "显示密码" })).toHaveAttribute("aria-pressed", "true")
  view.rerender(field("zh-CN", "Host toggle"))
  expect(screen.getByRole("button", { name: "Host toggle" })).toBeVisible()
})

it("localizes duration summaries and retains numeric form data and caller description", () => {
  const field = (locale: LimoLocale) => (
    <LimoLocaleProvider locale={locale}>
      <form aria-label="form">
        <DurationField label="Length" description="Caller guidance" name="minutes" defaultValue={95} />
      </form>
    </LimoLocaleProvider>
  )
  const view = render(field("en"))
  const input = screen.getByRole("spinbutton", { name: "Length" })
  expect(screen.getByLabelText("Duration equivalent")).toHaveTextContent("1 hour 35 minutes")
  view.rerender(field("zh-CN"))
  expect(screen.getByRole("spinbutton", { name: "Length" })).toBe(input)
  expect(input).toHaveValue(95)
  expect(input).toHaveAccessibleDescription(/Caller guidance/)
  expect(screen.getByLabelText("时长换算")).toHaveTextContent("1 小时 35 分钟")
  expect(new FormData(screen.getByRole("form", { name: "form" }) as HTMLFormElement).get("minutes")).toBe(
    "95",
  )
})

it("keeps the ColorField raw draft and caller override when locale switches", () => {
  const field = (locale: LimoLocale, invalid?: string) => (
    <LimoLocaleProvider locale={locale}>
      <ColorField label="Color" defaultValue="#123" messages={invalid ? { invalid } : undefined} />
    </LimoLocaleProvider>
  )
  const view = render(field("en"))
  const input = screen.getByRole("textbox", { name: "Color" })
  fireEvent.change(input, { target: { value: "#oops" } })
  fireEvent.blur(input)
  expect(screen.getByText("Enter a hex color such as #369 or #336699.")).toBeVisible()
  view.rerender(field("zh-CN"))
  expect(screen.getByRole("textbox", { name: "Color" })).toBe(input)
  expect(input).toHaveValue("#oops")
  expect(screen.getByText("请输入十六进制颜色，例如 #369 或 #336699。")).toBeVisible()
  expect(screen.getByRole("img", { name: "颜色预览 #112233" })).toBeVisible()
  view.rerender(field("zh-CN", "Host validation"))
  expect(screen.getByText("Host validation")).toBeVisible()
})

it("keeps exact hex colors and calculated contrast ratio, translating only descriptive labels", () => {
  render(
    <LimoLocaleProvider locale="zh-CN">
      <ContrastPreview foreground="#000" background="#fff" label="Caller contrast" />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("region", { name: "Caller contrast" })).toBeVisible()
  const status = screen.getByRole("status")
  expect(status).toHaveTextContent("21.00:1")
  expect(status).toHaveTextContent("#000000")
  expect(status).toHaveTextContent("#ffffff")
  expect(status).toHaveTextContent("AA 普通文本")
})

it("retains the selected wheel option and emits the original caller ID after locale switch", () => {
  const change = vi.fn()
  const picker = (locale: LimoLocale) => (
    <LimoLocaleProvider locale={locale}>
      <WheelPicker
        label="Interval"
        options={[
          { value: "a", label: "First" },
          { value: "b", label: "Second" },
        ]}
        defaultValue="a"
        onValueChange={change}
      />
    </LimoLocaleProvider>
  )
  const view = render(picker("en"))
  view.rerender(picker("zh-CN"))
  expect(screen.getByRole("option", { name: "First" })).toHaveAttribute("aria-selected", "true")
  fireEvent.click(screen.getByRole("button", { name: "下一项：Interval" }))
  expect(change).toHaveBeenCalledExactlyOnceWith("b")
  expect(screen.getByRole("option", { name: "Second" })).toHaveAttribute("aria-selected", "true")
})

it("localizes stepper stock name but preserves supplied labels and native ISO date values", () => {
  const change = vi.fn()
  const content = (locale: LimoLocale, ariaLabel?: string) => (
    <LimoLocaleProvider locale={locale}>
      <Stepper current={1} steps={["Account", "Confirm"]} aria-label={ariaLabel} onStepChange={change} />
      <DateField label="Date" defaultValue="2026-12-23" />
      <DateTimeField label="Date-time" defaultValue="2026-12-23T09:30" />
    </LimoLocaleProvider>
  )
  const view = render(content("en"))
  const date = screen.getByLabelText("Date")
  const dateTime = screen.getByLabelText("Date-time")
  // The caller override is undefined in the first render; native inputs are not force-reformatted.
  view.rerender(content("zh-CN", "Caller stepper"))
  expect(screen.getByRole("list", { name: "Caller stepper" })).toBeVisible()
  expect(screen.getByLabelText("Date")).toBe(date)
  expect(date).toHaveValue("2026-12-23")
  expect(screen.getByLabelText("Date-time")).toBe(dateTime)
  expect(dateTime).toHaveValue("2026-12-23T09:30")
  fireEvent.click(screen.getByRole("button", { name: "Account" }))
  expect(change).toHaveBeenCalledExactlyOnceWith(0)
  view.rerender(
    <LimoLocaleProvider locale="zh-CN">
      <Stepper current={1} steps={["Account", "Confirm"]} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("list", { name: "进度" })).toBeVisible()
})
