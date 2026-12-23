import { AdaptiveHeight, Button, Input } from "@limo-ui/react"
import { AudioLines, Check, FileText, Search, X } from "lucide-react"
import { useState } from "react"
import type { Words } from "./words"
import { agenda, type Id, type Session } from "./model"
function Coast() {
  return (
    <svg
      className="gn-coast"
      viewBox="0 0 240 159"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="162" cy="62" r="31" fill="#f2ab5f" stroke="none" opacity=".8" />
      <path d="M13 104H227M11 99l22-9 14 3 20-11 28 1 18 9 32 5 41-2 24 5 19-4" opacity=".45" />
      <path d="m32 113 25-8 12-12 20-4 18 6 9 10 17 8H32Zm42-23 4-41h11l5 41M76 49h15v-4H76zM78 45V35h11v10m-14-10 8-7 9 7zm8-7v-6m1 17v3m-2 45v-7h4v7m-8-27h12m-13 6h14M61 100l13-4 3 4 6-3 12 3M102 52l39-8m-39 12 12 1M136 102h26m29 0h12" />
      <path d="M25 120h33m13-2h26m9 5h39m-98 5h38m3 7h27m17-20h37m28-4h21m-20 11h24m-58 7h31m-65 6h18m28 3h20M167 113l5 6h17l6-6zm13-2V86l-11 24h10m4-18 8 18h-8zM24 58q6-2 10 4 2-7 10-7m-6-8q4-1 7 3 2-4 6-4m116-21q4-1 8 3 2-5 8-5" />
    </svg>
  )
}
export function Library({
  w,
  books,
  id,
  visit,
}: {
  w: Words
  books: Record<Id, Session>
  id: Id
  visit: (id: Id) => void
}) {
  const [query, search] = useState("")
  const ids = agenda.filter((key) => w[key].toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <nav className="gn-library" aria-label={w.library}>
      <div className="gn-search">
        <Search size={15} />
        <Input
          aria-label={w.search}
          placeholder={w.search}
          value={query}
          onValueChange={search}
          maxLength={64}
        />
        {query && (
          <Button
            variant="ghost"
            iconOnly
            size="sm"
            aria-label={w.clear}
            onClick={(e) => {
              e.currentTarget.parentElement?.querySelector("input")?.focus()
              search("")
            }}
          >
            <X size={14} />
          </Button>
        )}
      </div>
      <AdaptiveHeight>
        {!ids.length && <p className="gn-hint">{w.empty}</p>}
        {ids.map((key, i) => (
          <div key={key}>
            {(i === 0 || key === "audio") && <h4>{key === "audio" ? w.yesterday : w.today}</h4>}
            <button
              aria-label={w[key]}
              aria-current={id === key ? "page" : undefined}
              onClick={() => visit(key)}
            >
              {books[key].mode === "ended" ? <FileText size={16} /> : <AudioLines size={16} />}
              <span>
                {w[key]}
                <small>
                  {key === "pier" ? "10:30" : key === "night" ? "15:00" : "09:15"} ·{" "}
                  {books[key].count || books[key].mode !== "paused" ? w[books[key].mode] : w.untouched}
                </small>
              </span>
              {key === id && <Check size={14} />}
            </button>
          </div>
        ))}
      </AdaptiveHeight>
      <footer>
        <Coast />
        {w.inspired}
      </footer>
    </nav>
  )
}
