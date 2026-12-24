import { StrictMode, useState } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import "@limo-ui/react/styles.css"
import { Button } from "@limo-ui/react"
import { LocaleProvider, useLocale } from "../../i18n"
import { CodexCase } from "./CodexCase"

function Preview() {
  const { locale } = useLocale()
  const [dark, setDark] = useState(false)
  const next = dark ? "light" : "dark"
  return (
    <>
      <header className="preview">
        <h1>GitHub / Codex</h1>
        <Button
          variant="ghost"
          onClick={() => {
            document.documentElement.dataset.limoTheme = next
            setDark(!dark)
          }}
        >
          {locale === "zh-CN"
            ? `切换到${next === "light" ? "浅色" : "深色"}主题`
            : `Switch to ${next} theme`}
        </Button>
      </header>
      <main>
        <CodexCase />
      </main>
    </>
  )
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LocaleProvider>
      <Preview />
    </LocaleProvider>
  </StrictMode>,
)
