import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource-variable/geist"
import "@limo-ui/react/styles.css"
import { LocaleProvider, LanguageControl, useLocale } from "../../i18n"
import { OpenCodeCase } from "./OpenCodeCase"
const mode = window.matchMedia("(prefers-color-scheme: dark)")
function theme() {
  document.documentElement.dataset.limoTheme = mode.matches ? "dark" : "light"
}
theme()
mode.addEventListener("change", theme)
function Preview() {
  const { locale } = useLocale()
  document.title =
    locale === "en" ? "Switchback · OpenCode-inspired session" : "Switchback · 灵感来自 OpenCode 的编程会话"
  return (
    <div style={{ display: "grid", gridTemplateRows: "auto minmax(0,1fr)", height: "100dvh" }}>
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingInline: 12,
        }}
      >
        <h1 style={{ fontSize: 14 }}>OpenCode</h1>
        <LanguageControl />
      </header>
      <section style={{ containerType: "size" }}>
        <OpenCodeCase />
      </section>
    </div>
  )
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LocaleProvider>
      <Preview />
    </LocaleProvider>
  </StrictMode>,
)
