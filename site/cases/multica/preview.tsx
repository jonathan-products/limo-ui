import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource-variable/geist"
import "@limo-ui/react/styles.css"
import { MulticaCase } from "./MulticaCase"

const mode = window.matchMedia("(prefers-color-scheme: dark)")
function theme() {
  document.documentElement.dataset.limoTheme = mode.matches ? "dark" : "light"
}
theme()
mode.addEventListener("change", theme)
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MulticaCase />
  </StrictMode>,
)
