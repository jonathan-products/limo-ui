import { useState } from "react"
import { ArrowRight, ArrowUpRight } from "lucide-react"
import { catalog, type Category } from "./catalog"
import ScaledPreview from "./ScaledPreview"

const highlights = [
  { category: "AI", id: "AIChat" },
  { category: "Application", id: "MultiStepForm" },
  { category: "Inputs", id: "Button" },
  { category: "Display", id: "ImageCompare" },
] as const satisfies readonly { category: Category; id: string }[]

export default function Home() {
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
          <span>{catalog.length} components</span> Open-source React UI <ArrowRight size={15} />
        </a>
        <h1>UI for modern applications</h1>
        <p>Explore interactive React components for everyday interfaces and AI workflows.</p>
        <div className="home-actions">
          <a className="home-primary" href="#/components">
            Browse components <ArrowRight size={16} />
          </a>
          <a className="home-secondary" href="#/docs/installation">
            Get started
          </a>
        </div>
      </section>
      <section className="home-showcase" aria-labelledby="showcase-heading">
        <h2 id="showcase-heading">Explore the library</h2>
        <p>Live examples for building interfaces with Limo UI.</p>
        <div className="showcase-tabs" aria-label="Featured categories">
          {highlights.map(({ category }) => (
            <button
              key={category}
              aria-pressed={selected === category}
              onClick={() => setSelected(category)}
            >
              {category}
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
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </section>
      <div className="home-more">
        <a href="https://limoui.com/guides/ai-chat/">Read component and case guides <ArrowRight size={16} /></a>
        <a href="#/playground">
          Open playground <ArrowRight size={16} />
        </a>
      </div>
    </main>
  )
}
