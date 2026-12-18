import { useState } from "react"
import { catalog } from "./catalog"
import { roadmap } from "./roadmap"
export const phases = ["Live prototypes", "Foundations", "Applications", "AI interfaces", "Specialized"]
export function Roadmap() {
  const [query, setQuery] = useState("")
  const [phase, setPhase] = useState(-1)
  const groups = roadmap
    .filter((g) => phase === -1 || phase === g.phase)
    .map((g) => ({
      ...g,
      items: g.items.filter((item) =>
        (g.group + " " + item).toLowerCase().includes(query.trim().toLowerCase()),
      ),
    }))
    .filter((g) => g.items.length)
  return (
    <main className="page inner-page roadmap">
      <h1>Roadmap</h1>
      <p className="subtitle">
        The current priority is the design language. Live prototypes are available to try. Planned work
        begins after design review.
      </p>
      <div className="filters">
        <nav>
          {["All", ...phases].map((name, i) => (
            <button
              className="site-btn filter"
              key={name}
              aria-pressed={i - 1 === phase}
              onClick={() => setPhase(i - 1)}
            >
              {name}
            </button>
          ))}
        </nav>
        <input
          type="search"
          aria-label="Find a component"
          placeholder="Find a component…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <p role="status">{groups.reduce((sum, g) => sum + g.items.length, 0)} checklist items</p>
      {phases.map((name, i) => {
        const matches = groups.filter((g) => g.phase === i)
        return !matches.length ? null : (
          <section key={i}>
            <h2>{name}</h2>
            <div className="roadmap-grid">
              {matches.map((g) => (
                <div key={g.group}>
                  <h3>{g.group}</h3>
                  <ul>
                    {g.items.map((item) => (
                      <li key={item}>
                        {i === 0 ? <a href={catalog.find((c) => c.title === item)?.url}>{item}</a> : item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )
      })}
    </main>
  )
}
