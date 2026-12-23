import { useEffect, useState } from "react"
import { AgentActivityIndicator, Button, Checkbox, Dialog, Progress, Textarea } from "@limo-ui/react"
import { ListTree, Sparkles } from "lucide-react"
import { build, initial, outline, parse, type Line } from "./deck"
import type { Studio } from "./GammaCase"

type Run = { lines: Line[]; index: number; breakAt: number }
export function Generate({ d }: { d: Studio }) {
  const { t, deck, locale, commit, serial } = d
  const [open, set] = useState(false)
  const [draft, write] = useState<string | null>(null)
  const [attempted, validate] = useState(false)
  const [interruption, simulate] = useState(false)
  const [failed, fail] = useState(false)
  const [run, start] = useState<Run | null>(null)
  const source = draft ?? outline(deck, locale)
  const lines = parse(source)
  const error = typeof lines === "string" ? lines : null
  function change(next: boolean) {
    set(next)
    if (!next) {
      start(null)
      fail(false)
      validate(false)
      simulate(false)
    }
  }
  function edit(text: string) {
    write(text)
    validate(false)
    fail(false)
  }
  function generate() {
    if (typeof lines === "string") {
      validate(true)
      return
    }
    start({ lines, index: 0, breakAt: interruption ? Math.ceil(lines.length / 2) : 0 })
    fail(false)
    simulate(false)
  }
  useEffect(() => {
    if (!run) return
    const timer = window.setTimeout(() => {
      const index = run.index + 1
      if (run.breakAt === index) {
        start(null)
        fail(true)
        return
      }
      if (index < run.lines.length) {
        start({ ...run, index })
        return
      }
      commit(build(run.lines, serial, deck.palette), "generate")
      write(null)
      change(false)
    }, 180)
    return () => window.clearTimeout(timer)
  }, [run])
  return (
    <Dialog
      className="pr-dialog pr-outline"
      title={t.create}
      description={t.newDeck}
      open={open}
      onOpenChange={change}
      trigger={
        <Button
          size="sm"
          variant="secondary"
          aria-label={t.outline}
          title={t.outline}
          className="pr-generate"
        >
          <ListTree size={16} />
          <span>{t.outline}</span>
        </Button>
      }
    >
      {run ? (
        <div className="pr-building">
          <AgentActivityIndicator
            status="running"
            label={t.progress + " " + (run.index + 1) + " / " + run.lines.length}
          />
          <Progress value={(100 * run.index) / run.lines.length} aria-label={t.progress} />
          <p>{run.lines[run.index].title}</p>
          <Button onClick={() => start(null)} variant="secondary">
            {t.stop}
          </Button>
        </div>
      ) : (
        <>
          <div className="pr-foot">
            <b>{t.draft}</b>
            <Button variant="ghost" size="sm" onClick={() => edit(outline(initial.deck, locale))}>
              {t.sample}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => edit(outline(deck, locale))}>
              {t.fromDeck}
            </Button>
          </div>
          <Textarea
            rows={10}
            aria-label={t.draft}
            value={source}
            onValueChange={edit}
            aria-invalid={attempted && !!error}
          />
          {attempted && error ? (
            <p role="alert">{t[error]}</p>
          ) : (
            <small>
              {typeof lines === "string" ? t.format : lines.length + " " + t.cards + " · " + t.draftHint}
            </small>
          )}
          {failed && <p role="alert">{t.fault}</p>}
          <Checkbox checked={interruption} onCheckedChange={simulate} label={t.fail} />
          <div className="pr-foot">
            <Button variant="secondary" onClick={() => change(false)}>
              {t.cancel}
            </Button>
            <Button onClick={generate}>
              <Sparkles size={16} />
              {failed ? t.retry : t.generate}
            </Button>
          </div>
        </>
      )}
    </Dialog>
  )
}
