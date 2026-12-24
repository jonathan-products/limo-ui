import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource-variable/geist"
import "@limo-ui/react/styles.css"
import { LocaleProvider, LanguageControl, useLocale } from "../../i18n"
import { GranolaCase } from "./GranolaCase"
const mode = window.matchMedia("(prefers-color-scheme: dark)")
function theme() {
  document.documentElement.dataset.limoTheme = mode.matches ? "dark" : "light"
}
theme()
mode.addEventListener("change", theme)
function Preview() {
  const { locale } = useLocale()
  document.title =
    locale === "en" ? "Daymark · Granola-inspired meeting notes" : "Daymark · 灵感来自 Granola 的会议笔记"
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
        <h1 style={{ fontSize: 14 }}>Granola</h1>
        <LanguageControl />
      </header>
      <section style={{ containerType: "size" }}>
        <GranolaCase />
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
