import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource-variable/geist"
import "@limo-ui/react/styles.css"
import "../../site.css"
import "../../layout.css"
import { StackAICase } from "./StackAICase"

if (matchMedia("(prefers-color-scheme: dark)").matches) document.documentElement.dataset.limoTheme = "dark"
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <StackAICase />
  </StrictMode>,
)
