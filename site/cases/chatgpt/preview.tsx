import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import "@limo-ui/react/styles.css"
import { ChatGPTCase } from "./ChatGPTCase"

document.documentElement.dataset.limoTheme = matchMedia("(prefers-color-scheme: dark)").matches
  ? "dark"
  : "light"
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ChatGPTCase />
  </StrictMode>,
)
