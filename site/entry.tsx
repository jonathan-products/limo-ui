import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { App } from "./App"
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import "@limo-ui/react/styles.css"
import "./site.css"
import "./layout.css"
import "./document-motion.css"
import "./navigation-motion.css"
import "./cases/cases.css"
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
