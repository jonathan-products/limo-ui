import { useLayoutEffect, useRef, useState } from "react"
import { ArrowRight, ArrowUpRight } from "lucide-react"
import { catalog, type Category } from "./catalog"
import { useLocale } from "./i18n"
import { usePanelTransition } from "./navigationMotion"
import ScaledPreview from "./ScaledPreview"
import { Illustration } from "./cases/Illustration"
import { projects, featuredCopy, type CaseLocale } from "./cases/projects"
import "./home-cases.css"

const highlights = [
  { category: "AI", id: "AIChat" },
  { category: "Application", id: "MultiStepForm" },
  { category: "Inputs", id: "Button" },
  { category: "Display", id: "ImageCompare" },
] as const satisfies readonly { category: Category; id: string }[]

function FeaturedCases({ locale }: { locale: CaseLocale }) {
  const copy = featuredCopy[locale]
  const gallery = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const list = gallery.current!
    function updateEdges() {
      const range = list.scrollHeight - list.clientHeight
      const top = list.scrollTop
      const edge = range < 1 ? "none" : top <= 1 ? "start" : top >= range - 1 ? "end" : "middle"
      if (list.dataset.scroll !== edge) list.dataset.scroll = edge
    }
    updateEdges()
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateEdges)
    resize?.observe(list)
    list.addEventListener("scroll", updateEdges, { passive: true })
    return () => {
      resize?.disconnect()
      list.removeEventListener("scroll", updateEdges)
    }
  }, [locale])
  return (
    <section className="home-cases" aria-labelledby="home-cases-heading">
      <div className="home-cases-header">
        <h2 id="home-cases-heading">{copy.title}</h2>
        <a href="#/cases">
          {copy.all} <span>{projects.length}</span> <ArrowRight size={16} aria-hidden />
        </a>
      </div>
      <p>{copy.caption}</p>
      <div ref={gallery} className="home-case-list" role="region" aria-label={copy.browse} tabIndex={0}>
        {projects.map(({ id, name, category, summary, categoryZh, summaryZh }) => (
          <article key={id}>
            <Illustration id={id} />
            <div>
              <small>{locale === "en" ? category : categoryZh}</small>
              <h3 id={"home-case-" + id}>
                {name}
                <ArrowRight size={15} aria-hidden />
              </h3>
              <p id={"home-task-" + id}>{locale === "en" ? summary : summaryZh}</p>
            </div>
            <a
              href={"#/cases/" + id}
              id={"home-launch-" + id}
              aria-labelledby={"home-case-" + id}
              aria-describedby={"home-task-" + id}
            />
          </article>
        ))}
      </div>
    </section>
  )
}

export default function Home() {
  const { locale, t, text } = useLocale()
  const [selected, setSelected] = useState<Category>("AI")
  const highlight = highlights.find((item) => item.category === selected)!
  const showcase = usePanelTransition<HTMLDivElement>(selected, "lift")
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
      <FeaturedCases locale={locale} />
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
        <div ref={showcase} className="showcase-grid site-panel">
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
        <a href={locale === "zh-CN" ? "https://limoui.com/zh-cn/guides/" : "https://limoui.com/guides/"}>
          {t("Read component and case guides")} <ArrowRight size={16} />
        </a>
        <a href="#/playground">
          {t("Open playground")} <ArrowRight size={16} />
        </a>
      </div>
    </main>
  )
}
