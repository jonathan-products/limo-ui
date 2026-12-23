import { describe, expect, it, afterEach, vi } from "vitest"
import { render, screen, fireEvent, cleanup } from "@testing-library/react"
import {
  LanguageControl,
  LocaleProvider,
  locales,
  resolveLocale,
  supportedLocale,
  useLocale,
} from "../site/i18n"
import { messages } from "../site/messages"

afterEach(() => {
  cleanup()
  localStorage.clear()
  history.replaceState(null, "", "/")
  document.documentElement.lang = "en"
})

describe("site locale", () => {
  it("uses explicit URL, preference, browser language, then English", () => {
    expect(resolveLocale("?lang=zh-CN", "en", ["en-US"])).toBe("zh-CN")
    expect(resolveLocale("", "zh-CN", ["en-GB"])).toBe("zh-CN")
    expect(resolveLocale("?lang=fr", null, ["de", "zh-Hans"])).toBe("zh-CN")
    expect(resolveLocale("", null, ["fr", "ja", "zh-TW"])).toBe("en")
    expect(supportedLocale("zh-Hant")).toBeUndefined()
  })

  it("keeps shared dictionary keys and nonblank values in every locale", () => {
    const keys = Object.keys(messages.en).sort()
    for (const locale of locales) {
      expect(Object.keys(messages[locale]).sort()).toEqual(keys)
      expect(Object.values(messages[locale]).every((value) => value.trim().length > 0)).toBe(true)
    }
  })

  it("switches without navigating or losing the deep link, saves preference and updates page language", () => {
    history.replaceState(null, "", "/?other=keep&lang=en#/cases/linear")
    function Content() {
      const { t, href } = useLocale()
      return (
        <>
          <LanguageControl />
          <h1>{t("Cases")}</h1>
          <a href={href("#/components/AIChat")}>Link</a>
          <input defaultValue="in progress" />
        </>
      )
    }
    render(
      <LocaleProvider>
        <Content />
      </LocaleProvider>,
    )
    expect(screen.getByRole("heading", { name: "Cases" })).toBeVisible()
    const input = screen.getByRole("textbox")
    fireEvent.change(input, { target: { value: "edited" } })
    fireEvent.change(screen.getByRole("combobox", { name: "Website language" }), {
      target: { value: "zh-CN" },
    })
    expect(screen.getByRole("heading", { name: "案例" })).toBeVisible()
    expect(screen.getByRole("combobox", { name: "网站语言" })).toBeVisible()
    expect(screen.getByRole("textbox")).toBe(input)
    expect(input).toHaveValue("edited")
    expect(location.hash).toBe("#/cases/linear")
    expect(location.search).toContain("lang=zh-CN")
    expect(location.search).toContain("other=keep")
    expect(localStorage.getItem("limo-site-language")).toBe("zh-CN")
    expect(document.documentElement.lang).toBe("zh-CN")
    expect(screen.getByRole("link")).toHaveAttribute("href", "?other=keep&lang=zh-CN#/components/AIChat")
  })
})

it("keeps default English fragment-only links compatible", () => {
  history.replaceState(null, "", "/#/cases/linear")
  localStorage.setItem("limo-site-language", "en")
  function Content() {
    const { href } = useLocale()
    return <a href={href("#/components/Input")}>Link</a>
  }
  render(
    <LocaleProvider>
      <Content />
    </LocaleProvider>,
  )
  expect(screen.getByRole("link")).toHaveAttribute("href", "#/components/Input")
})

it("keeps selected language and draft when URL history changes are blocked", () => {
  history.replaceState(null, "", "/?lang=en#/cases/linear")
  const replace = vi.spyOn(history, "replaceState").mockImplementation(() => {
    throw new DOMException("Unable to update file URL", "SecurityError")
  })
  function Content() {
    const { t } = useLocale()
    return (
      <>
        <LanguageControl />
        <h1>{t("Cases")}</h1>
        <input defaultValue="draft" />
      </>
    )
  }
  try {
    render(
      <LocaleProvider>
        <Content />
      </LocaleProvider>,
    )
    const input = screen.getByRole("textbox")
    fireEvent.change(input, { target: { value: "edited" } })
    fireEvent.change(screen.getByRole("combobox", { name: "Website language" }), {
      target: { value: "zh-CN" },
    })
    expect(screen.getByRole("heading", { name: "案例" })).toBeVisible()
    fireEvent(window, new PopStateEvent("popstate"))
    expect(screen.getByRole("heading", { name: "案例" })).toBeVisible()
    expect(input).toHaveValue("edited")
  } finally {
    replace.mockRestore()
  }
})
