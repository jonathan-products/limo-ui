import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource-variable/geist"
import "@limo-ui/react/styles.css"
import { LimoLocaleProvider } from "@limo-ui/react"
import { MulticaCase } from "./MulticaCase"

const mode = window.matchMedia("(prefers-color-scheme: dark)")
function theme() {
  document.documentElement.dataset.limoTheme = mode.matches ? "dark" : "light"
}
theme()
mode.addEventListener("change", theme)
const root = createRoot(document.getElementById("root")!)
function renderPreview() {
  const locale = location.hash === "#zh-CN" ? "zh-CN" : "en"
  document.documentElement.lang = locale
  document.title =
    locale === "zh-CN"
      ? "Tandem · 灵感来自 Multica 的团队工作区"
      : "Tandem · Multica-inspired team workspace"
  root.render(
    <StrictMode>
      <h1 className="limo-visually-hidden">{document.title}</h1>
      <LimoLocaleProvider locale={locale}>
        <MulticaCase locale={locale} />
      </LimoLocaleProvider>
    </StrictMode>,
  )
}
renderPreview()
window.addEventListener("hashchange", renderPreview)
