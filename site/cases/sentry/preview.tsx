import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource-variable/geist"
import "@limo-ui/react/styles.css"
import { LocaleProvider, LanguageControl, useLocale } from "../../i18n"
import { SentryCase } from "./SentryCase"
const mode = window.matchMedia("(prefers-color-scheme: dark)")
function theme() {
  document.documentElement.dataset.limoTheme = mode.matches ? "dark" : "light"
}
theme()
mode.addEventListener("change", theme)
function Preview() {
  const { locale } = useLocale()
  document.title =
    locale === "en" ? "Faultline · Sentry-inspired error monitor" : "Faultline · 灵感来自 Sentry 的异常监控"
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
        <h1 style={{ fontSize: 14 }}>Sentry</h1>
        <LanguageControl />
      </header>
      <section style={{ containerType: "size" }}>
        <SentryCase />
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
