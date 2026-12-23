import { StrictMode, useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import "@limo-ui/react/styles.css"
import { Button, LimoLocaleProvider } from "@limo-ui/react"
import { copy, type Locale } from "./copy"
import { LangfuseCase } from "./LangfuseCase"

function Preview() {
  const [dark, setDark] = useState(false)
  const [locale, setLocale] = useState<Locale>(
    new URLSearchParams(location.search).get("lang") === "zh-CN" ? "zh-CN" : "en",
  )
  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])
  const t = copy[locale]
  const next = dark ? "light" : "dark"
  return (
    <LimoLocaleProvider locale={locale}>
      <header className="preview">
        <h1>Langfuse</h1>
        <Button size="sm" variant="ghost" onClick={() => setLocale(locale === "en" ? "zh-CN" : "en")}>
          {locale === "en" ? "中文" : "English"}
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            document.documentElement.dataset.limoTheme = next
            setDark(!dark)
          }}
        >
          {dark ? t.previewLight : t.previewDark}
        </Button>
      </header>
      <main>
        <LangfuseCase locale={locale} />
      </main>
    </LimoLocaleProvider>
  )
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Preview />
  </StrictMode>,
)
