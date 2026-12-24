import { useState } from "react"
import { ArtifactPanel, ArtifactVersionHistory, Dialog } from "@limo-ui/react"
import { History } from "lucide-react"
import type { Studio } from "./GammaCase"
import { changeList, plain, runs, value, type Revision } from "./deck"
import { Canvas } from "./Canvas"

function Compare({ d, version }: { d: Studio; version: Revision }) {
  const { locale, t, deck } = d
  const shown = version.deck
  const current = version.id === d.state.id
  const changes = changeList(deck, shown, locale)
  const [index, select] = useState(
    Math.max(
      0,
      shown.cards.findIndex((c) => c.id === deck.active),
    ),
  )
  const card = shown.cards[index]
  return (
    <>
      {!current && (
        <p>
          {t.compare} · {changes.map((key) => t[key]).join(" · ") || t.same}
        </p>
      )}
      <div className="pr-pair" data-single={current}>
        {(current ? [deck] : [deck, shown]).map((data, i) => {
          const c = i ? card : (data.cards.find((other) => other.id === card.id) ?? data.cards[index])
          return (
            <div key={i}>
              <small>{i ? t.selected : t.current}</small>
              {c ? (
                <Canvas locale={locale} index={data.cards.indexOf(c)} card={c} palette={data.palette} />
              ) : (
                <span>—</span>
              )}
            </div>
          )
        })}
      </div>
      <ArtifactPanel
        label={t.text}
        value={card.id}
        onValueChange={(id) => select(shown.cards.findIndex((c) => c.id === id))}
        artifacts={shown.cards.map((c, i) => ({
          id: c.id,
          kind: "text",
          title: i + 1 + " · " + value(c.title, locale),
          content: plain(runs(c, locale)),
        }))}
      />
    </>
  )
}
export function Versions({ d }: { d: Studio }) {
  const { state, t } = d
  const [open, set] = useState(false)
  const [id, choose] = useState("")
  const entries = [state, ...state.past]
  return (
    <Dialog
      className="pr-dialog pr-history"
      title={t.history}
      open={open}
      onOpenChange={(next) => {
        if (next) choose(String(state.past[0]?.id ?? state.id))
        set(next)
      }}
      trigger={
        <button className="pr-icon" aria-label={t.history} title={t.history}>
          <History size={17} />
        </button>
      }
    >
      <ArtifactVersionHistory
        label={t.changes}
        versions={entries.map((version) => ({
          id: String(version.id),
          title: "V" + version.id + " · " + t[version.action],
          timestamp: version.deck.cards.length + " " + t.cards,
          body: <Compare key={version.id} d={d} version={version} />,
        }))}
        currentId={String(state.id)}
        value={id}
        onValueChange={choose}
        onRestore={(key) => {
          const rev = entries.find((v) => String(v.id) === key)
          if (rev) d.commit({ ...rev.deck }, "restore")
          set(false)
        }}
      />
    </Dialog>
  )
}
