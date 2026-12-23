import { useState } from "react"
import { ArrowRight, ArrowUpRight } from "lucide-react"
import { catalog, type Category } from "./catalog"
import { useLocale } from "./i18n"
import ScaledPreview from "./ScaledPreview"

const highlights = [
  { category: "AI", id: "AIChat" },
  { category: "Application", id: "MultiStepForm" },
  { category: "Inputs", id: "Button" },
  { category: "Display", id: "ImageCompare" },
] as const satisfies readonly { category: Category; id: string }[]

export default function Home() {
  const { locale, t, text } = useLocale()
  const [selected, setSelected] = useState<Category>("AI")
  const highlight = highlights.find((item) => item.category === selected)!
  const featured = [
    ...catalog.filter((entry) => entry.id === highlight.id),
    ...catalog.filter((entry) => entry.category === selected && entry.id !== highlight.id),
  ].slice(0, 3)
  return (
    <main className="home page">
      <section className="home-hero">
        <a className="home-badge" href="#/components">
          <span>{locale === "zh-CN" ? `${catalog.length} 个组件` : `${catalog.length} components`}</span>{" "}
          {t("Open-source React UI")} <ArrowRight size={15} />
        </a>
        <h1>{t("UI for modern applications")}</h1>
        <p>{t("Explore interactive React components for everyday interfaces and AI workflows.")}</p>
        <div className="home-actions">
          <a className="home-primary" href="#/components">
            {t("Browse components")} <ArrowRight size={16} />
          </a>
          <a className="home-secondary" href="#/docs/installation">
            {t("Get started")}
          </a>
        </div>
      </section>
      <section className="home-showcase" aria-labelledby="showcase-heading">
        <h2 id="showcase-heading">{t("Explore the library")}</h2>
        <p>{t("Live examples for building interfaces with Limo UI.")}</p>
        <div className="showcase-tabs" aria-label={t("Featured categories")}>
          {highlights.map(({ category }) => (
            <button
              key={category}
              aria-pressed={selected === category}
              onClick={() => setSelected(category)}
            >
              {text(category)}
            </button>
          ))}
        </div>
        <div className="showcase-grid">
          {featured.map((item) => (
            <article className="showcase-card" key={item.id}>
              <div className="stage showcase-stage">
                <ScaledPreview item={item} />
              </div>
              <a className="showcase-link" href={item.url}>
                {item.title} <ArrowUpRight size={15} />
              </a>
              <p>{text(item.description)}</p>
            </article>
          ))}
        </div>
      </section>
      <div className="home-more">
        <a href="#/playground">
          {t("Open playground")} <ArrowRight size={16} />
        </a>
      </div>
    </main>
  )
}
