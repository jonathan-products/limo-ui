import { describe, expect, it, afterEach } from "vitest"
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
    fireEvent.change(screen.getByRole("combobox", { name: "Language" }), { target: { value: "zh-CN" } })
    expect(screen.getByRole("heading", { name: "案例" })).toBeVisible()
    expect(screen.getByRole("combobox", { name: "语言" })).toBeVisible()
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
