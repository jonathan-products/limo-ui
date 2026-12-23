import { useLocale } from "./i18n"
import { useEffect, useState } from "react"
import { Button, Card, Checkbox, Input, Progress, Slider, Switch } from "@limo-ui/react"
import { Check, RotateCcw } from "lucide-react"
import { CodeBlock } from "./CodeBlock"

const accents = {
  Blue: ["#205fe7", "#84b1ff"],
  Teal: ["#007868", "#55dec4"],
  Amber: ["#a4510a", "#ffbc6c"],
  Rose: ["#be2854", "#ff95b6"],
  Graphite: ["#33343a", "#dedee3"],
}
export const curves = {
  Gentle: {
    spring: "cubic-bezier(0.19, 1.38, 0.38, 1)",
    ease: "cubic-bezier(0.2, 0.78, 0.22, 1)",
    damping: 34,
  },
  Quick: { spring: "cubic-bezier(0.2, 0.7, 0.3, 1)", ease: "cubic-bezier(0.2, 0.7, 0.3, 1)", damping: 43 },
  Bouncy: {
    spring: "cubic-bezier(0.22, 1.65, 0.4, 1)",
    ease: "cubic-bezier(0.15, 1.16, 0.36, 1)",
    damping: 24,
  },
}
export type Feel = keyof typeof curves
const defaults = {
  feel: "Gentle" as Feel,
  color: "Blue" as keyof typeof accents,
  rounding: 1.25,
  unit: 4,
  speed: 1,
  elevation: 1,
}
type Theme = typeof defaults
const ranges = [
  { field: "rounding", name: "Corner radius", min: 0, max: 2, step: 0.25 },
  { field: "unit", name: "Spacing", min: 3, max: 5, step: 0.5 },
  { field: "elevation", name: "Shadow intensity", min: 0, max: 2, step: 0.25 },
  { field: "speed", name: "Motion duration", min: 0, max: 2, step: 0.25 },
] as const
function loadTheme(): Theme {
  try {
    const parsed = JSON.parse(localStorage.getItem("limo:tokens") ?? "null")
    if (
      parsed &&
      Object.hasOwn(accents, parsed.color) &&
      ranges.every(
        ({ field, min, max }) =>
          Number.isFinite(parsed[field]) && parsed[field] >= min && parsed[field] <= max,
      )
    )
      return { ...parsed, feel: Object.hasOwn(curves, parsed.feel) ? parsed.feel : "Gentle" }
  } catch {
    /* Invalid or unavailable storage falls back to the defaults. */
  }
  return defaults
}
export function useTheme() {
  const [dark, setDark] = useState(document.documentElement.dataset.limoTheme === "dark")
  const [values, setValues] = useState(loadTheme)
  const palette = accents[values.color]
  const motion = curves[values.feel]
  const css =
    ":root, [data-limo-theme] {\n" +
    "  --limo-spring: " +
    motion.spring +
    ";\n  --limo-ease: " +
    motion.ease +
    ";\n" +
    ranges
      .map(({ field }) => "  --limo-" + field + ": " + values[field] + (field === "unit" ? "px" : "") + ";")
      .join("\n") +
    '\n}\n:root, [data-limo-theme="light"] {\n  --limo-accent: ' +
    palette[0] +
    ';\n}\n[data-limo-theme="dark"] {\n  --limo-accent: ' +
    palette[1] +
    ";\n}"
  useEffect(() => {
    const mode = dark ? "dark" : "light"
    document.documentElement.dataset.limoTheme = mode
    try {
      localStorage.setItem("limo:theme", mode)
      localStorage.setItem("limo:tokens", JSON.stringify(values))
    } catch {
      /* In private browsing the preview still works for this tab. */
    }
  }, [dark, values])
  return { dark, toggle: () => setDark(!dark), values, setValues, css }
}
export type ThemeSettings = ReturnType<typeof useTheme>

export function Editor({ theme }: { theme: ThemeSettings }) {
  const { t, text } = useLocale()
  const { values, setValues, dark } = theme
  return (
    <div className="editor">
      <div className="editor-heading">
        {t("Accent color")}{" "}
        <button className="site-btn" onClick={() => setValues(defaults)}>
          <RotateCcw size={13} /> {t("Reset")}
        </button>
      </div>
      <div className="swatches">
        {(Object.keys(accents) as (keyof typeof accents)[]).map((color) => (
          <button
            key={color}
            aria-label={text(color)}
            aria-pressed={values.color === color}
            style={{ backgroundColor: accents[color][Number(dark)] }}
            onClick={() => setValues({ ...values, color })}
          >
            {values.color === color && <Check size={16} />}
          </button>
        ))}
      </div>
      <div className="feel">
        <span>{t("Motion feel")}</span>
        <div role="group" aria-label={t("Motion feel")}>
          {(Object.keys(curves) as Feel[]).map((feel) => (
            <button
              className="site-btn"
              key={text(feel)}
              aria-pressed={values.feel === feel}
              onClick={() => setValues({ ...values, feel })}
            >
              {text(feel)}
            </button>
          ))}
        </div>
      </div>
      {ranges.map(({ field, name, ...props }) => (
        <Slider
          key={field}
          {...props}
          value={values[field]}
          onValueChange={(next) => setValues((prev) => ({ ...prev, [field]: next }))}
          label={
            <span className="editor-label">
              {text(name)}{" "}
              <span>
                {values[field]}
                {field === "unit" ? "px" : "×"}
              </span>
            </span>
          }
        />
      ))}
    </div>
  )
}

export function TokenStudio({ theme }: { theme: ThemeSettings }) {
  const { t, locale } = useLocale()
  return (
    <main className="page inner-page">
      <p className="page-kicker">{t("Design system")}</p>
      <h1>{t("Design tokens")}</h1>
      <p className="subtitle">
        {t("Tune the library across every preview. Your theme is saved in this browser.")}
      </p>
      <div className="split">
        <div id="token-editor">
          <Editor theme={theme} />
          <h2 id="theme-css">{t("Theme CSS")}</h2>
          <p>{t("Import these overrides after the Limo UI stylesheet.")}</p>
          <CodeBlock text={theme.css} label="theme.css" />
        </div>
        <div className="stage token-preview">
          <Card>
            <h2>{t("Notifications")}</h2>
            <Input type="email" aria-label={t("Email")} placeholder={t("Your email address")} />
            <Checkbox label={t("Product announcements")} defaultChecked />
            <Switch label={t("Weekly summary")} defaultChecked />
            <Progress label={t("Storage · 65%")} value={65} />
            <Button onClick={theme.toggle}>
              {t(theme.dark ? "Preview light theme" : "Preview dark theme")}
            </Button>
          </Card>
        </div>
      </div>
      <h2 id="token-layers">{t("Token layers")}</h2>
      <p>
        {locale === "zh-CN" ? (
          <>
            通过 <code>--limo-unit</code> 等基础令牌修改整体尺寸，通过 <code>--limo-surface</code>{" "}
            等语义令牌调整面板样式，也可使用 <code>--limo-button-radius</code> 等组件变量调整单个控件。
          </>
        ) : (
          <>
            Set a primitive like <code>--limo-unit</code> to change the scale, a semantic role like{" "}
            <code>--limo-surface</code> to restyle panels, or a component variable like{" "}
            <code>--limo-button-radius</code> for a single control.
          </>
        )}
      </p>
      <CodeBlock
        label={t("Overrides")}
        text={
          ":root {\n  --limo-unit: 4px;\n  --limo-surface: var(--limo-white);\n}\n\n.toolbar {\n  --limo-button-radius: 999px;\n}"
        }
      />
    </main>
  )
}
